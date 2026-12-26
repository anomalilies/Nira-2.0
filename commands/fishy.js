const { randomInt } = require("node:crypto");
const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const fish = require("../data/fish.json");
const db = require("../db");

function castLine() {
  let roll = randomInt(fish.reduce((total, group) => total + group.weight, 0));
  const group = fish.find(({ weight }) => (roll -= weight) < 0);
  return {
    group,
    type: group.type.replace("total", "").toLowerCase(),
    amount: group.max ? randomInt(group.min, group.max + 1) : 0,
    pun: group.puns[randomInt(group.puns.length)],
  };
}

module.exports = {
  needsDatabase: true,
  anywhere: true,
  data: new SlashCommandBuilder()
    .setName("fishy")
    .setDescription("Go fishing!")
    .addUserOption((option) => option.setName("user").setDescription("Who you want to fish for.")),
  async execute(interaction) {
    const target = interaction.options.getUser("user") ?? interaction.user;
    if (target.bot) {
      return interaction.reply({ content: "Bots can't hold a fishing rod!", flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply();
    const { group, type, amount, pun } = castLine();
    const gift = target.id !== interaction.user.id;

    if (!(await db.takeTurn(interaction.user.id, gift ? amount : 0))) {
      const next = db.nextFish(await db.getStats(interaction.user.id));
      const wait = new EmbedBuilder()
        .setColor(colour)
        .setTitle("Hold Up!")
        .setDescription(next ? `You can fish again <t:${next}:R>.` : "You can fish again in a moment.");
      return interaction.editReply({ embeds: [wait] });
    }

    const current = await db.addCatch(target.id, type, amount);
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setTitle(group.catch.replace("{amount}", amount))
      .addFields({ name: "Mr. Fish says...", value: `> ${pun}` })
      .setFooter({ text: `${target.username} has ${current} fishy`, iconURL: target.displayAvatarURL() })
      .setTimestamp();
    const message = await interaction.editReply({ embeds: [embed] });

    // Just decoration, so don't mind if the bot isn't allowed to react here
    const reaction = interaction.client.emojis.cache.has(group.reaction) ? group.reaction : "🎣";
    await message.react(reaction).catch(() => {});
  },
};
