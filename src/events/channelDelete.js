const { Events, EmbedBuilder } = require('discord.js');

// Track deletions
const deletionTracker = new Map();

module.exports = {
  name: Events.ChannelDelete,
  async execute(channel) {
    if (!channel.guild) return;

    const db = channel.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(channel.guild.id);

    if (!config || !config.anti_nuke_enabled) return;

    const executor = await getAuditLogExecutor(channel.guild, 'CHANNEL_DELETE');
    if (!executor) return;

    const key = `${channel.guild.id}-${executor.id}`;
    const now = Date.now();
    const deletions = deletionTracker.get(key) || [];

    // Clean old deletions (older than 10 seconds)
    const recentDeletions = deletions.filter(del => now - del < 10000);
    recentDeletions.push(now);
    deletionTracker.set(key, recentDeletions);

    // If more than 3 deletions in 10 seconds
    if (recentDeletions.length >= 3) {
      try {
        const member = await channel.guild.members.fetch(executor.id);
        if (member && member.bannable) {
          await channel.guild.bans.create(executor.id, { reason: 'Anti-nuke: Suppression massive de salons' });

          // Log
          if (config.log_channel) {
            const logChannel = channel.guild.channels.cache.get(config.log_channel);
            if (logChannel) {
              const embed = new EmbedBuilder()
                .setTitle('Anti-nuke activé')
                .setColor(0xff0000)
                .addFields(
                  { name: 'Utilisateur', value: `${executor.tag} (${executor.id})`, inline: true },
                  { name: 'Action détectée', value: 'Suppression massive de salons', inline: true },
                  { name: 'Action prise', value: 'Bannissement automatique', inline: false }
                )
                .setTimestamp();
              await logChannel.send({ embeds: [embed] });
            }
          }
        }
      } catch (error) {
        console.error('Erreur lors de l\'anti-nuke salons:', error);
      }
    }
  },
};

async function getAuditLogExecutor(guild, actionType) {
  try {
    const auditLogs = await guild.fetchAuditLogs({ type: actionType, limit: 1 });
    const entry = auditLogs.entries.first();
    return entry ? entry.executor : null;
  } catch (error) {
    console.error('Erreur lors de la récupération des logs d\'audit:', error);
    return null;
  }
}