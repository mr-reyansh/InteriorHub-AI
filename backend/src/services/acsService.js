const { CommunicationIdentityClient } = require('@azure/communication-identity');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

let identityClient = null;

const getClient = () => {
  if (identityClient) return identityClient;
  const connectionString = process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
  if (!connectionString) {
    logger.warn('Azure Communication Services not configured.');
    return null;
  }
  identityClient = new CommunicationIdentityClient(connectionString);
  return identityClient;
};

exports.createACSUser = async (userId) => {
  const client = getClient();
  if (!client) {
    return { acs_user_id: `mock_user_${userId}`, token: `mock_token_${Date.now()}` };
  }
  const user = await client.createUser();
  const tokenResponse = await client.getToken(user, ["voip", "chat"]);
  return { acs_user_id: user.communicationUserId, token: tokenResponse.token };
};

exports.getACSToken = async (acsUserId) => {
  const client = getClient();
  if (!client) return `mock_token_${Date.now()}`;
  const tokenResponse = await client.getToken({ communicationUserId: acsUserId }, ["voip", "chat"]);
  return tokenResponse.token;
};

exports.createMeetingRoom = async (appointmentId) => {
  // Simple UUID fallback if ACS is not configured for Rooms
  // Real implementation would use CommunicationRoomsClient (beta) or Teams Interop
  const roomId = uuidv4();
  const appUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  return {
    roomId,
    joinUrl: `${appUrl}/meeting/${roomId}`
  };
};

exports.deleteMeetingRoom = async (roomId) => {
  logger.info(`Deleted meeting room ${roomId}`);
  return true;
};
