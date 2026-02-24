const { Events, EmbedBuilder } = require('discord.js');

// Track deletions
const roleDeletionTracker = new Map();

module.exports = {
  name: Events.GuildRoleDelete,
  async execute(role) {
    const db = role.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(role.guild.id);

    if (!config || !config.anti_nuke_enabled) return;

    const executor = await getAuditLogExecutor(role.guild, 'ROLE_DELETE');
    if (!executor) return;

    const key = `${role.guild.id}-${executor.id}`;
    const now = Date.now();
    const deletions = roleDeletionTracker.get(key) || [];

    // Clean old deletions (older than 10 seconds)
    const recentDeletions = deletions.filter(del => now - del < 10000);
    recentDeletions.push(now);
    roleDeletionTracker.set(key, recentDeletions);

    // If more than 3 deletions in 10 seconds
    if (recentDeletions.length >= 3) {
      try {
        const member = await role.guild.members.fetch(executor.id);
        if (member && member.bannable) {
          await role.guild.bans.create(executor.id, { reason: 'Anti-nuke: Suppression massive de rôles' });

          // Log
          if (config.log_channel) {
            const logChannel = role.guild.channels.cache.get(config.log_channel);
            if (logChannel) {
              const embed = new EmbedBuilder()
                .setTitle('Anti-nuke activé')
                .setColor(0xff0000)
                .addFields(
                  { name: 'Utilisateur', value: `${executor.tag} (${executor.id})`, inline: true },
                  { name: 'Action détectée', value: 'Suppression massive de rôles', inline: true },
                  { name: 'Action prise', value: 'Bannissement automatique', inline: false }
                )
                .setTimestamp();
              await logChannel.send({ embeds: [embed] });
            }
          }
        }
      } catch (error) {
        console.error('Erreur lors de l\'anti-nuke rôles:', error);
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