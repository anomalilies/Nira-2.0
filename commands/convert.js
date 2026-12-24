const { EmbedBuilder, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const { getFooterData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("convert")
    .setDescription("Convert from one currency to another.")
    .addNumberOption((option) =>
      option
        .setName("value")
        .setDescription("The value of the currency you're converting from.")
        .setRequired(true)
        .setMinValue(0),
    )
    .addStringOption((option) =>
      option
        .setName("fromcurrency")
        .setDescription("The three-letter code of the currency to convert from, such as GBP.")
        .setRequired(true)
        .setMinLength(3)
        .setMaxLength(3),
    )
    .addStringOption((option) =>
      option
        .setName("tocurrency")
        .setDescription("The three-letter code of the currency to convert to, such as JPY.")
        .setRequired(true)
        .setMinLength(3)
        .setMaxLength(3),
    ),
  async execute(interaction) {
    const value = interaction.options.getNumber("value");
    const from = interaction.options.getString("fromcurrency").toUpperCase();
    const to = interaction.options.getString("tocurrency").toUpperCase();

    await interaction.deferReply();
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || from === to) {
      return interaction.editReply("Please give me two different three-letter currency codes, like GBP and JPY.");
    }

    let rate;
    try {
      // Free daily European Central Bank rates, about 30 major currencies
      const response = await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (response.status >= 500) throw new Error(`status ${response.status}`);
      rate = (await response.json()).rates?.[to];
    } catch (error) {
      console.error("Currency lookup failed:", error.message);
      return interaction.editReply("The exchange rate service isn't answering. Please try again later!");
    }
    if (!rate) return interaction.editReply(`Sorry, I can't convert ${from} to ${to}.`);

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor({ name: `💰 ${value} ${from} equals:` })
      .setTitle(`${(value * rate).toFixed(2)} ${to}`)
      .setFooter(getFooterData(interaction))
      .setTimestamp();
    return interaction.editReply({ embeds: [embed] });
  },
};
