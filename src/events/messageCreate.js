const { Events, EmbedBuilder } = require('discord.js');

// Anti-spam tracking
const messageCache = new Map();

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (!message.guild || message.author.bot) return;

    const db = message.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(message.guild.id);

    if (!config) return;

    // Anti-spam
    if (config.anti_spam_enabled) {
      const userId = message.author.id;
      const now = Date.now();
      const userMessages = messageCache.get(userId) || [];

      // Clean old messages (older than 10 seconds)
      const recentMessages = userMessages.filter(msg => now - msg.timestamp < 10000);

      recentMessages.push({ content: message.content, timestamp: now });
      messageCache.set(userId, recentMessages);

      // Check for spam
      if (recentMessages.length >= 5) {
        // Check for duplicate messages
        const duplicates = recentMessages.filter(msg => msg.content === message.content).length;
        if (duplicates >= 3) {
          // Spam detected
          try {
            await message.delete();
            await message.member.timeout(300000, 'Spam détecté'); // 5 minutes timeout

            // Log
            if (config.log_channel) {
              const logChannel = message.guild.channels.cache.get(config.log_channel);
              if (logChannel) {
                const embed = new EmbedBuilder()
                  .setTitle('Spam détecté')
                  .setColor(0xff0000)
                  .addFields(
                    { name: 'Utilisateur', value: `${message.author.tag} (${message.author.id})`, inline: true },
                    { name: 'Canal', value: `${message.channel}`, inline: true },
                    { name: 'Action', value: 'Message supprimé + Timeout 5min', inline: false }
                  )
                  .setTimestamp();
                await logChannel.send({ embeds: [embed] });
              }
            }
          } catch (error) {
            console.error('Erreur lors de la gestion du spam:', error);
          }
          return;
        }
      }

      // Check for excessive mentions
      const mentionCount = message.mentions.users.size + message.mentions.roles.size;
      if (mentionCount > 5) {
        try {
          await message.delete();
          await message.member.timeout(600000, 'Trop de mentions'); // 10 minutes

          if (config.log_channel) {
            const logChannel = message.guild.channels.cache.get(config.log_channel);
            if (logChannel) {
              const embed = new EmbedBuilder()
                .setTitle('Trop de mentions')
                .setColor(0xff0000)
                .addFields(
                  { name: 'Utilisateur', value: `${message.author.tag} (${message.author.id})`, inline: true },
                  { name: 'Canal', value: `${message.channel}`, inline: true },
                  { name: 'Mentions', value: mentionCount.toString(), inline: true },
                  { name: 'Action', value: 'Message supprimé + Timeout 10min', inline: false }
                )
                .setTimestamp();
              await logChannel.send({ embeds: [embed] });
            }
          }
        } catch (error) {
          console.error('Erreur lors de la gestion des mentions excessives:', error);
        }
        return;
      }
    }

    // Anti-raid basic (check account age)
    if (config.anti_raid_enabled) {
      const accountAge = Date.now() - message.author.createdTimestamp;
      const minAge = 7 * 24 * 60 * 60 * 1000; // 7 days

      if (accountAge < minAge) {
        try {
          await message.delete();
          await message.member.timeout(3600000, 'Compte trop récent (anti-raid)'); // 1 hour

          if (config.log_channel) {
            const logChannel = message.guild.channels.cache.get(config.log_channel);
            if (logChannel) {
              const embed = new EmbedBuilder()
                .setTitle('Anti-raid: Compte récent')
                .setColor(0xff0000)
                .addFields(
                  { name: 'Utilisateur', value: `${message.author.tag} (${message.author.id})`, inline: true },
                  { name: 'Âge du compte', value: `${Math.floor(accountAge / (24 * 60 * 60 * 1000))} jours`, inline: true },
                  { name: 'Action', value: 'Message supprimé + Timeout 1h', inline: false }
                )
                .setTimestamp();
              await logChannel.send({ embeds: [embed] });
            }
          }
        } catch (error) {
          console.error('Erreur lors de l\'anti-raid:', error);
        }
        return;
      }
    }
  },
};