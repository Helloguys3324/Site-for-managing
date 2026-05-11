import sql from "@/app/api/utils/sql";

/**
 * Simulates sending an email notification
 * @param {string} email - The recipient email
 * @param {string} subject - The subject of the email
 * @param {string} body - The body of the email
 */
export async function simulateEmail(email, subject, body) {
  console.log(`\n======================================================`);
  console.log(`✉️  SIMULATED EMAIL SENT`);
  console.log(`------------------------------------------------------`);
  console.log(`To:      ${email}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body:    ${body}`);
  console.log(`======================================================\n`);
}

/**
 * Creates an in-app notification and simulates an email
 * @param {string} userId - ID of the user to notify
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {string} entityType - E.g. 'tender', 'offer'
 * @param {string} entityId - The ID of the related entity
 */
export async function createNotification(userId, title, body, entityType, entityId) {
  try {
    // Insert into DB
    await sql`
      INSERT INTO notifications (user_id, title, body, entity_type, entity_id)
      VALUES (${userId}, ${title}, ${body}, ${entityType}, ${entityId})
    `;

    // Fetch user email to simulate sending an email
    const userRows = await sql`SELECT email, name FROM auth_users WHERE id = ${userId}`;
    if (userRows.length > 0) {
      const user = userRows[0];
      await simulateEmail(user.email, title, `Hello ${user.name || "User"},\n\n${body}`);
    }
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}

/**
 * Notifies multiple users (e.g. all bidders or specific ones)
 * @param {Array<string>} userIds - Array of user IDs
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {string} entityType - Entity type
 * @param {string} entityId - Entity ID
 */
export async function notifyUsers(userIds, title, body, entityType, entityId) {
  for (const userId of userIds) {
    await createNotification(userId, title, body, entityType, entityId);
  }
}
