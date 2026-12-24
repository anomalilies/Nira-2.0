const fs = require("node:fs");
const path = require("node:path");
const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");

// The wording lives in TERMS.md and PRIVACY.md, so there's only one copy to edit
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8").trim();
const terms = read("TERMS.md");
const privacy = read("PRIVACY.md");

module.exports = {
  data: new SlashCommandBuilder().setName("tos").setDescription("Read Nira's Terms of Service and Privacy Policy."),
  async execute(interaction) {
    const embeds = [
      new EmbedBuilder().setColor(colour).setTitle("Terms of Service").setDescription(terms),
      new EmbedBuilder().setColor(colour).setTitle("Privacy Policy").setDescription(privacy),
    ];
    return interaction.reply({ embeds, flags: MessageFlags.Ephemeral });
  },
};
