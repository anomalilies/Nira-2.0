const { MessageFlags, SlashCommandBuilder } = require("discord.js");
const { guildId, ownerId } = require("../config.json");

module.exports = {
  onlyIn: guildId,
  data: new SlashCommandBuilder()
    .setName("say")
    .setDescription("Let Nira speak her mind.")
    .setDefaultMemberPermissions(0) // hidden from everyone but admins
    .addStringOption((option) =>
      option.setName("message").setDescription("[REDACTED]").setRequired(true).setMaxLength(2000),
    ),
  async execute(interaction) {
    if (interaction.user.id !== ownerId) {
      return interaction.reply({
        content: "This command can only be used by the bot owner!",
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.channel.sendTyping();
    await new Promise((resolve) => setTimeout(resolve, 1350));
    await interaction.channel.send(interaction.options.getString("message"));
    return interaction.deleteReply();
  },
};
