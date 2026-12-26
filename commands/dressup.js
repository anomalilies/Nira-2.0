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
const { ACCESSORIES, HAIR, REQUIRED, TABS, choices, put, random } = require("../dressup/rules");
const { SHOP, firstHat, itemFor } = require("../dressup/shop");
const { pack, unpack } = require("../dressup/state");

const SHADES = ["white", "dotted", "black"];
const SINGLE = { backHair: "back hair", eyes: "eyes", arms: "arms", tops: "top", dresses: "dress", bottoms: "bottoms", eyebrows: "eyebrows" };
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

function describe({ i, label }, category) {
  if (HAIR.includes(category)) return `${capital(SINGLE[category] ?? TABS.find(({ id }) => id === category).name)}, ${SHADES[(label - 1) % 3]}`;
  if (category !== "accessories") return capital(SINGLE[category] ?? TABS.find(({ id }) => id === category).name);
  let { name } = ACCESSORIES[i];
  if (name === "hat") name = i < firstHat + 3 ? "beret" : "baseball cap";
  if (name === "eyepatch") name = i < ACCESSORIES.findIndex((a) => a.name === "eyepatch") + 3 ? "left eyepatch" : "right eyepatch";
  const sameName = ACCESSORIES.map((a, n) => (a.name === ACCESSORIES[i].name ? n : -1)).filter((n) => n >= 0);
  return capital(name) + (sameName.length % 3 ? "" : `, ${SHADES[sameName.indexOf(i) % 3]}`);
}

// The whole message: picture, menus and buttons
async function render({ user, name, outfit, category, page = 0, wallet, notice, buying }) {
  const id = (action, extra = "") => ["dressup", action, user, category ?? "", page, extra, pack(outfit)].join(":");
  const button = (action, label, style, extra) => new ButtonBuilder().setCustomId(id(action, extra)).setLabel(label).setStyle(style);

  const rows = [
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(id("open"))
        .setPlaceholder("Change something...")
        .addOptions(TABS.map((tab) => ({ label: capital(tab.name), value: tab.id, default: tab.id === category }))),
    ),
  ];
  const lines = [`**${escapeMarkdown(name)}**'s character`];
  const buttons = [];
  let shown = [];

  if (category) {
    const all = list(outfit, category, wallet);
    const pages = Math.ceil(all.length / PAGE);
    shown = all.slice(page * PAGE, (page + 1) * PAGE);
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(id("pick"))
          .setPlaceholder(pages > 1 ? `Pick a number (page ${page + 1} of ${pages})` : "Pick a number")
          .addOptions(
            shown.map((choice) => ({
              label: `${choice.label}. ${describe(choice, category)}`,
              value: String(choice.i),
              ...(choice.locked
                ? { description: `🔒 ${SHOP[itemFor[choice.i]].price} fishy to unlock` }
                : choice.worn && !REQUIRED.includes(category)
                  ? { description: "Wearing now. Pick again to take it off" }
                  : {}),
            })),
          ),
      ),
    );
    if (pages > 1) {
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
        button("random", "🎲 Randomise", ButtonStyle.Primary),
        button("done", "Done", ButtonStyle.Success),
      ),
    );
  }

  return {
    content: lines.join("\n"),
    files: [new AttachmentBuilder(await draw(outfit, category, shown), { name: "character.png" })],
    attachments: [],
    components: rows,
  };
}

module.exports = {
  data: new SlashCommandBuilder().setName("dressup").setDescription("Get a random character, then dress them up!"),

  async execute(interaction) {
    await interaction.deferReply();
    const wallet = await getWallet(interaction.user.id);
    const { attachments, ...message } = await render({
      user: interaction.user.id,
      name: interaction.member.displayName,
      outfit: randomOutfit(wallet),
      wallet,
    });
    return interaction.editReply(message);
  },

  // Someone used a menu or button under a character
  async component(interaction) {
    const [, action, user, category, page, extra, packed] = interaction.customId.split(":");
    if (interaction.user.id !== user) {
      return interaction.reply({ content: "This isn't your character! Use `/dressup` to make your own.", flags: MessageFlags.Ephemeral });
    }

    await interaction.deferUpdate();
    const name = interaction.member.displayName;
    const view = { user, name, outfit: unpack(packed), category: category || undefined, page: Number(page) };

    if (action === "done") {
      return interaction.editReply({
        content: `**${escapeMarkdown(name)}** made a character with \`/dressup\` ✨`,
        files: [new AttachmentBuilder(await draw(view.outfit), { name: "character.png" })],
        attachments: [],
        components: [],
      });
    }

    view.wallet = await getWallet(user);
    if (action === "random") {
      view.outfit = randomOutfit(view.wallet);
      view.category = undefined;
      view.page = 0;
    } else if (action === "open") {
      view.category = interaction.values[0];
      // Start on the page with whatever is being worn
      const worn = list(view.outfit, view.category, view.wallet).findIndex((choice) => choice.worn);
      view.page = Math.floor(Math.max(worn, 0) / PAGE);
      if (HAIR.includes(view.category) && list(view.outfit, view.category, view.wallet)[0].blocked) {
        view.notice = "Hair is tucked away under a hijab. Pick a different head to change it.";
      }
    } else if (action === "turn") {
      view.page += extra === "next" ? 1 : -1;
    } else if (action === "pick") {
      const i = Number(interaction.values[0]);
      const choice = list(view.outfit, view.category, view.wallet).find((item) => item.i === i);
      if (choice?.locked) {
        const { name: item, price } = SHOP[itemFor[i]];
        if (view.wallet.balance >= price) {
          view.buying = i;
          view.notice = `🔒 Unlock **${item}** in every colour? You'd keep them for good.`;
        } else {
          view.notice = `🔒 **${capital(item)}** cost ${price} fishy. You need ${price - view.wallet.balance} more, so get \`/fishy\`!`;
        }
      } else if (!choice || choice.blocked) {
        view.notice = "That doesn't go with what they're wearing.";
      } else if (choice.worn && view.category === "accessories") {
        view.outfit.accessories = view.outfit.accessories.filter((n) => n !== i);
      } else if (choice.worn) {
        if (!REQUIRED.includes(view.category)) delete view.outfit[view.category];
      } else {
        view.outfit = put(view.outfit, view.category, i);
      }
    } else if (action === "buy") {
      const i = Number(extra);
      const { name: item, price } = SHOP[itemFor[i]];
      const bought = view.wallet.owned.has(itemFor[i]) || (await db.unlock(user, itemFor[i], price));
      view.wallet = await getWallet(user);
      if (bought) {
        const choice = list(view.outfit, view.category, view.wallet).find((item) => item.i === i);
        if (!choice.blocked) view.outfit = put(view.outfit, view.category, i);
        view.notice = `🎉 You unlocked **${item}**!`;
      } else {
        view.notice = "You don't have enough fishy for that any more.";
      }
    }
    return interaction.editReply(await render(view));
  },
};
