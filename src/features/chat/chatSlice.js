import { createAsyncThunk, createSlice, nanoid } from '@reduxjs/toolkit';
import { fetchMessages, postMessage } from '../../services/chatApi';

const initialState = {
  messages: [],
  status: 'idle',
  error: null,
  sending: false,
  retrying: false,
  pendingMessages: [],
};

export const loadMessages = createAsyncThunk('chat/loadMessages', async () => {
  const messages = await fetchMessages();
  return messages;
});

export const sendMessage = createAsyncThunk('chat/sendMessage', async ({ author, text }) => {
  const message = await postMessage({ author, text });
  return message;
});

export const retryPendingMessages = createAsyncThunk('chat/retryPendingMessages', async (_, { getState }) => {
  const { pendingMessages } = getState().chat;
  const results = [];

  for (const pending of pendingMessages) {
    try {
      const message = await postMessage({ author: pending.author, text: pending.text });
      results.push({ status: 'success', pendingId: pending.id, message });
    } catch (error) {
      results.push({
        status: 'error',
        pendingId: pending.id,
        error: error.message ?? 'Gửi tin nhắn thất bại.',
      });
    }
  }

  return results;
});

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: {
      reducer(state, action) {
        state.messages.push(action.payload);
      },
      prepare(author, text) {
        return {
          payload: {
            id: nanoid(),
            author,
            text,
            timestamp: Date.now(),
          },
        };
      },
    },
    clearMessages(state) {
      state.messages = [];
      state.pendingMessages = [];
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loadMessages.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadMessages.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.messages = action.payload.map(message => ({
          ...message,
          timestamp: message.timestamp ?? Date.now(),
          clientId: null,
          pending: false,
          lastError: null,
        }));
      })
      .addCase(loadMessages.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message ?? 'Không thể tải lịch sử chat';
      })
      .addCase(sendMessage.pending, (state, action) => {
        state.sending = true;
        state.error = null;
        const clientId = action.meta.requestId;
        const { author, text } = action.meta.arg ?? {};
        if (!text) {
          return;
        }

        const displayAuthor = author || 'Ẩn danh';
        state.pendingMessages.push({
          id: clientId,
          author: displayAuthor,
          text,
          attempts: 1,
          lastError: null,
        });

        state.messages.push({
          id: clientId,
          clientId,
          author: displayAuthor,
          text,
          timestamp: Date.now(),
          pending: true,
          lastError: null,
        });
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.sending = false;
        const clientId = action.meta.requestId;
        state.pendingMessages = state.pendingMessages.filter(message => message.id !== clientId);

        const serverMessage = action.payload;
        const enrichedMessage = {
          ...serverMessage,
          timestamp: serverMessage.timestamp ?? Date.now(),
          clientId,
          pending: false,
          lastError: null,
        };

        const existingIndex = state.messages.findIndex(message => message.clientId === clientId || message.id === clientId);

        if (existingIndex >= 0) {
          state.messages[existingIndex] = enrichedMessage;
        } else {
          state.messages.push(enrichedMessage);
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.sending = false;
        const messageError = action.error.message ?? 'Gửi tin nhắn thất bại';
        state.error = messageError;
        const clientId = action.meta.requestId;
        const pending = state.pendingMessages.find(message => message.id === clientId);
        if (pending) {
          pending.lastError = messageError;
          pending.attempts += 1;
        }
        const message = state.messages.find(item => item.clientId === clientId || item.id === clientId);
        if (message) {
          message.pending = true;
          message.lastError = messageError;
        }
      })
      .addCase(retryPendingMessages.pending, state => {
        state.retrying = true;
      })
      .addCase(retryPendingMessages.fulfilled, (state, action) => {
        state.retrying = false;
        action.payload.forEach(result => {
          const index = state.pendingMessages.findIndex(message => message.id === result.pendingId);
          if (index === -1) {
            return;
          }

          if (result.status === 'success') {
            const serverMessage = {
              ...result.message,
              timestamp: result.message.timestamp ?? Date.now(),
              clientId: result.pendingId,
              pending: false,
              lastError: null,
            };
            state.pendingMessages.splice(index, 1);

            const messageIndex = state.messages.findIndex(message => message.clientId === result.pendingId || message.id === result.pendingId);
            if (messageIndex >= 0) {
              state.messages[messageIndex] = serverMessage;
            } else {
              state.messages.push(serverMessage);
            }
          } else {
            const pendingMessage = state.pendingMessages[index];
            pendingMessage.attempts += 1;
            pendingMessage.lastError = result.error;

            const message = state.messages.find(item => item.clientId === result.pendingId || item.id === result.pendingId);
            if (message) {
              message.pending = true;
              message.lastError = result.error;
            }
          }
        });
      })
      .addCase(retryPendingMessages.rejected, (state, action) => {
        state.retrying = false;
        state.error = action.error.message ?? 'Không thể gửi lại tin nhắn.';
      });
  },
});

export const { addMessage, clearMessages } = chatSlice.actions;
export default chatSlice.reducer;
