const { Events, EmbedBuilder } = require('discord.js');

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    if (!message.guild || message.author.bot) return;

    const db = message.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(message.guild.id);

    if (!config || !config.log_channel) return;

    const logChannel = message.guild.channels.cache.get(config.log_channel);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setTitle('Message supprimé')
        .setColor(0xffa500)
        .addFields(
          { name: 'Auteur', value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: 'Canal', value: `${message.channel}`, inline: true },
          { name: 'Contenu', value: message.content || 'Contenu vide', inline: false }
        )
        .setTimestamp();
      await logChannel.send({ embeds: [embed] });
    }
  },
};