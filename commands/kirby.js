const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour, emojis } = require("../config.json");
const abilities = require("../data/copyabilities.json");
const { emoji, getAuthorData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kirby")
    .setDescription("What copy ability will Kirby get when he inhales you?"),
  async execute(interaction) {
    const total = abilities.reduce((acc, cur) => acc + cur.weight, 0);
    const threshold = Math.random() * total;

    let sum = 0;
    const group = abilities.find((group) => {
      sum += group.weight;
      return sum >= threshold;
    });

    const index = Math.floor(Math.random() * group.abilities.length);
    const ability = group.abilities[index];

    const author = getAuthorData(interaction);
    const reply = group.format.replace("{ability}", ability).replace("{name}", author.name);
    const embed = new EmbedBuilder().setColor(colour).setAuthor(author).setDescription(`${emoji(interaction.client, emojis.kirbsucc, "😮")} ${reply}`);

    return interaction.reply({ embeds: [embed] });
  },
};
