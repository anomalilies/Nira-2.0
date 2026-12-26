const {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  escapeMarkdown,
} = require("discord.js");
const db = require("../db");
const { PAGE, draw } = require("../dressup/draw");
const { ACCESSORIES, ART, HAIR, TABS, blank, choices, put, random } = require("../dressup/rules");
const { SHOP, itemFor } = require("../dressup/shop");
const { fromFileName, toFileName } = require("../dressup/state");
const { getAuthorData } = require("../util");

// Everyone keeps these. They can be swapped, but not taken off
const ALWAYS_ON = Object.keys(blank()).filter((id) => id !== "eyebrows"); // head, eyes, mouth, body, arms and shoes
// Category names. These are the website's, apart from any that Nira says differently
const NAMES = { ...Object.fromEntries(TABS.map(({ id, name }) => [id, name])), fringe: "fringe/bangs" };
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// What someone has unlocked and can spend. Without a database everything is free
async function getWallet(userId) {
  if (!db.enabled) return { owned: new Set(Object.keys(SHOP)), balance: 0 };
  const [stats, owned] = await Promise.all([db.getStats(userId), db.getUnlocks(userId)]);
  return { owned: new Set(owned), balance: (stats?.total_fish ?? 0) - (stats?.fish_spent ?? 0) };
}
const isLocked = (i, wallet) => Boolean(itemFor[i]) && !wallet.owned.has(itemFor[i]);

function randomOutfit(wallet) {
  const outfit = random();
  outfit.accessories = (outfit.accessories ?? []).filter((i) => !isLocked(i, wallet));
  return outfit;
}

const pickFrom = (options) => options[Math.floor(Math.random() * options.length)];

// Change one category and leave the rest of the character alone
function randomise(outfit, category, wallet) {
  if (category === "accessories") {
    const before = JSON.stringify([...(outfit.accessories ?? [])].sort());
    for (let tries = 0; tries < 30; tries++) {
      let next = { ...outfit, accessories: [] };
      for (const i of randomOutfit(wallet).accessories) {
        if (!choices(next, category).find((choice) => choice.i === i).blocked) next = put(next, category, i);
      }
      if (next.accessories.length && JSON.stringify([...next.accessories].sort()) !== before) return next;
    }
    return outfit;
  }

  // The website's own odds, so hijabs don't keep hiding everyone's hair
  if (category === "face") {
    let face = outfit.face;
    while (face === outfit.face) face = random().face;
    return put(outfit, category, face);
  }

  let options = choices(outfit, category).filter((choice) => !choice.blocked && !choice.worn);
  const matching = (test) => {
    const matches = options.filter(({ i }) => test(i));
    if (matches.length) options = matches;
  };
  // Skin matches the head, and hair matches the colour of the rest of the hair
  const dark = outfit.face >= 3 ? 1 : 0;
  if (category === "body") matching((i) => Math.floor(i / 2) === dark);
  if (category === "arms") matching((i) => (i < 40 ? Math.floor(i / 4) % 2 : i % 2) === dark);
  if (HAIR.includes(category)) {
    const shade = (id, i) => Math.floor(i / (ART[id].length / 3));
    const other = HAIR.find((id) => id !== category && outfit[id] !== undefined);
    if (other) matching((i) => shade(category, i) === shade(other, outfit[other]));
  }
  return options.length ? put(outfit, category, pickFrom(options).i) : outfit;
}

// Everything in a category, in the order it's numbered in the picture
function list(outfit, category, wallet) {
  let all = choices(outfit, category);
  // Hair comes as all the white, then dotted, then black. Put the three colours of each style side by side
  if (HAIR.includes(category)) {
    const styles = all.length / 3;
    all = all.map((_, n) => all[(n % 3) * styles + Math.floor(n / 3)]);
  }
  return all.map((choice, n) => ({
    ...choice,
    label: n + 1,
    locked: category === "accessories" && isLocked(choice.i, wallet),
  }));
}

// " (L)" or " (R)" for accessories that go on one side. Eyepatches come as three left, then three right
const firstPatch = ACCESSORIES.findIndex(({ name }) => name === "eyepatch");
function sideOf(i) {
  const { name } = ACCESSORIES[i];
  if (name.startsWith("left") || (name === "eyepatch" && i < firstPatch + 3)) return " (L)";
  return name.startsWith("right") || name === "eyepatch" ? " (R)" : "";
}

// The whole message: picture, menus and buttons
async function render({ user, name, outfit, category, page = 0, wallet, notice, buying }) {
  // These stay the same between updates. If they changed, clicking just as the picture updates would fail
  const id = (action, extra = "") => ["dressup", action, user, extra].join(":");
  const button = (action, label, style, extra) => new ButtonBuilder().setCustomId(id(action, extra)).setLabel(label).setStyle(style);

  const rows = [
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(id("open"))
        .setPlaceholder("Change something...")
        .addOptions(TABS.map((tab) => ({ label: capital(NAMES[tab.id]), value: tab.id, default: tab.id === category }))),
    ),
  ];
  const lines = [`**${escapeMarkdown(name)}**'s character`];
  const buttons = [];
  let shown = [];
  let stuck = false; // hair, while a hijab is on

  if (category) {
    const all = list(outfit, category, wallet);
    const pages = Math.ceil(all.length / PAGE);
    stuck = HAIR.includes(category) && all[0].blocked;
    if (stuck) lines.push("Hair is tucked away under a hijab. Pick a different head to change it.");
    shown = all.slice(page * PAGE, (page + 1) * PAGE);
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(id("pick", `${category}-${Date.now().toString(36)}`)) // a new one each time, so it goes back to blank
          .setPlaceholder(pages > 1 ? `Pick a number (page ${page + 1} of ${pages})` : "Pick a number")
          .addOptions(
            shown.map((choice) => ({
              label: `${choice.label}${category === "accessories" ? sideOf(choice.i) : ""}`,
              value: String(choice.i),
              ...(choice.locked
                ? { description: `🔒 ${SHOP[itemFor[choice.i]].price} fishy to unlock` }
                : choice.worn && !ALWAYS_ON.includes(category)
                  ? { description: "Wearing now. Select again to remove" }
                  : {}),
            })),
          ),
      ),
    );
    if (pages > 1) {
      lines.push("Use ◀ ▶ to change pages");
      buttons.push(
        button("turn", "◀", ButtonStyle.Secondary, "back").setDisabled(page === 0),
        button("turn", "▶", ButtonStyle.Secondary, "next").setDisabled(page >= pages - 1),
      );
    }
    if (category === "accessories" && db.enabled) lines.push(`You have **${wallet.balance}** fishy to spend 🐟`);
  }
  if (notice) lines.push(notice);

  if (buying !== undefined) {
    const { price } = SHOP[itemFor[buying]];
    rows.push(
      new ActionRowBuilder().addComponents(
        button("buy", `Unlock for ${price} fishy`, ButtonStyle.Success, buying),
        button("keep", "No thanks", ButtonStyle.Secondary),
      ),
    );
  } else {
    rows.push(
      new ActionRowBuilder().addComponents(
        ...buttons,
        ...(category
          ? [
              button("random", `🎲 Randomise ${NAMES[category]}`, ButtonStyle.Primary, "tab").setDisabled(stuck),
              button("random", "🎲 Randomise everything", ButtonStyle.Secondary, "all"),
            ]
          : [button("random", "🎲 Randomise", ButtonStyle.Primary, "all")]),
        button("done", "Done", ButtonStyle.Success),
      ),
    );
  }

  return {
    content: lines.join("\n"),
    files: [new AttachmentBuilder(await draw(outfit, category, shown), { name: toFileName({ category, page, outfit }) })],
    attachments: [],
    components: rows,
  };
}

// The page with whatever is being worn
function pageOf({ outfit, category, wallet }) {
  const worn = list(outfit, category, wallet).findIndex((choice) => choice.worn);
  return Math.floor(Math.max(worn, 0) / PAGE);
}

// The newest version of each recent character. Older ones are read back from their picture's file name
const latest = new Map();

// Do what a menu or button asks, and return the character afterwards
async function update(interaction, state) {
  const [, action, user, extra] = interaction.customId.split(":");
  if (!state) {
    return interaction.followUp({ content: "This character is from an older version. Use `/dressup` to make a new one!", flags: MessageFlags.Ephemeral }).then(() => state);
  }
  if (state.finished) return state;
  const { name } = getAuthorData(interaction);
  const view = { user, name, ...state };

  if (action === "done") {
    await interaction.editReply({
      content: `**${escapeMarkdown(name)}** made a character with \`/dressup\` ✨`,
      files: [new AttachmentBuilder(await draw(view.outfit), { name: "character.png" })],
      attachments: [],
      components: [],
    });
    return { finished: true };
  }

  view.wallet = await getWallet(user);
  if (action === "random") {
    const only = extra === "tab" && view.category;
    view.outfit = only ? randomise(view.outfit, only, view.wallet) : randomOutfit(view.wallet);
    if (only) view.page = pageOf(view);
  } else if (action === "open") {
    view.category = interaction.values[0];
    view.page = pageOf(view);
  } else if (action === "turn" && view.category) {
    const last = Math.ceil(list(view.outfit, view.category, view.wallet).length / PAGE) - 1;
    view.page = Math.min(Math.max(view.page + (extra === "next" ? 1 : -1), 0), last);
  } else if (action === "pick" && extra.startsWith(`${view.category}-`)) {
    const i = Number(interaction.values[0]);
    const choice = list(view.outfit, view.category, view.wallet).find((item) => item.i === i);
    if (choice?.locked && !choice.worn) {
      const { name: item, price } = SHOP[itemFor[i]];
      if (view.wallet.balance >= price) {
        view.buying = i;
        view.notice = `🔒 Unlock **${item}** in every colour and style? You'd keep them for good.`;
      } else {
        view.notice = `🔒 **${capital(item)}** cost ${price} fishy. You need ${price - view.wallet.balance} more, so get \`/fishy\`!`;
      }
    } else if (!choice || choice.blocked) {
      view.notice = "That doesn't go with what they're wearing.";
    } else if (choice.worn && view.category === "accessories") {
      view.outfit.accessories = view.outfit.accessories.filter((n) => n !== i);
    } else if (choice.worn) {
      if (!ALWAYS_ON.includes(view.category)) delete view.outfit[view.category];
    } else {
      view.outfit = put(view.outfit, view.category, i);
    }
  } else if (action === "buy") {
    const i = Number(extra);
    const { name: item, price } = SHOP[itemFor[i]];
    const bought = view.wallet.owned.has(itemFor[i]) || (await db.unlock(user, itemFor[i], price));
    view.wallet = await getWallet(user);
    if (bought) {
      const choice = list(view.outfit, "accessories", view.wallet).find((item) => item.i === i);
      if (!choice.blocked && !choice.worn) view.outfit = put(view.outfit, "accessories", i);
      view.notice = `🎉 You unlocked **${item}**!`;
    } else {
      view.notice = "You don't have enough fishy for that any more.";
    }
  }
  await interaction.editReply(await render(view));
  return { outfit: view.outfit, category: view.category, page: view.page };
}

module.exports = {
  anywhere: true,
  data: new SlashCommandBuilder().setName("dressup").setDescription("Get a random character, then dress them up!"),

  async execute(interaction) {
    await interaction.deferReply();
    const wallet = await getWallet(interaction.user.id);
    const { attachments, ...message } = await render({
      user: interaction.user.id,
      name: getAuthorData(interaction).name,
      outfit: randomOutfit(wallet),
      wallet,
    });
    return interaction.editReply(message);
  },

  // Someone used a menu or button under a character
  async component(interaction) {
    const [, , user] = interaction.customId.split(":");
    if (interaction.user.id !== user) {
      return interaction.reply({ content: "This isn't your character! Use `/dressup` to make your own.", flags: MessageFlags.Ephemeral });
    }

    await interaction.deferUpdate();

    // Do quick clicks one at a time, each starting from where the last one got to
    const { id } = interaction.message;
    const before = latest.get(id) ?? Promise.resolve(fromFileName(interaction.message.attachments.first()?.name));
    const after = before.then((state) => update(interaction, state));
    latest.delete(id);
    latest.set(id, after.catch(() => before)); // if this one goes wrong, carry on from the one before
    if (latest.size > 200) latest.delete(latest.keys().next().value);
    await after;
  },
};
