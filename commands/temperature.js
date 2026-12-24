const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const { getFooterData } = require("../util");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("temperature")
    .setDescription("Convert a temperature from Celsius to Fahrenheit, and vice-versa.")
    .addNumberOption((option) =>
      option.setName("value").setDescription("The value of the temperature you're converting from.").setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("unit")
        .setDescription("The unit of temperature you're converting from.")
        .setRequired(true)
        .addChoices({ name: "°C", value: "C" }, { name: "°F", value: "F" }),
    ),
  async execute(interaction) {
    const value = interaction.options.getNumber("value");
    const unit = interaction.options.getString("unit");

    let toUnit;
    let response;

    if (unit === "C" && value >= -273.15) {
      toUnit = "F";
      response = `${(value * (9 / 5) + 32).toFixed(1)}°${toUnit}`;
    } else if (unit === "F" && value >= -459.67) {
      toUnit = "C";
      response = `${(((value - 32) * 5) / 9).toFixed(1)}°${toUnit}`;
    } else {
      return interaction.reply({ content: "Invalid request.", flags: MessageFlags.Ephemeral });
    }

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setAuthor({ name: `🌡️ ${value}°${unit} equals:` })
      .setTitle(response)
      .setFooter(getFooterData(interaction));

    return interaction.reply({ embeds: [embed] });
  },
};
