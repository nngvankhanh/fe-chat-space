import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { clearMessages, loadMessages, retryPendingMessages, sendMessage } from '../features/chat/chatSlice';

function ChatPage() {
  const dispatch = useDispatch();
  const messages = useSelector(state => state.chat.messages);
  const status = useSelector(state => state.chat.status);
  const sending = useSelector(state => state.chat.sending);
  const error = useSelector(state => state.chat.error);
  const retrying = useSelector(state => state.chat.retrying);
  const pendingMessages = useSelector(state => state.chat.pendingMessages);
  const [author, setAuthor] = useState('Bạn');
  const [text, setText] = useState('');
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(loadMessages());
    }
  }, [dispatch, status]);

  const handleSubmit = event => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    setSubmitError(null);
    dispatch(sendMessage({ author: author || 'Ẩn danh', text: trimmed }))
      .unwrap()
      .then(() => {
        setText('');
      })
      .catch(err => {
        setSubmitError(err.message ?? 'Gửi tin nhắn thất bại.');
      });
  };

  useEffect(() => {
    if (pendingMessages.length === 0) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      if (retrying) {
        return;
      }
      dispatch(retryPendingMessages())
        .unwrap()
        .catch(err => {
          setSubmitError(err.message ?? 'Không thể gửi lại tin nhắn.');
        });
    }, 5000);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [dispatch, pendingMessages, retrying]);

  return (
    <section className="page">
      <header className="chat__header">
        <h1 className="page__title">Phòng chat</h1>
        <div className="chat__headerActions">
          <Link className="button button--ghost" to="/">
            ⟵ Về trang chính
          </Link>
          <button className="button button--danger" onClick={() => dispatch(clearMessages())} type="button">
            Xoá lịch sử
          </button>
        </div>
      </header>

      {status === 'loading' && <p className="chat__status">Đang tải lịch sử chat...</p>}
      {status === 'failed' && <p className="chat__status chat__status--error">{error}</p>}

      <ul className="chat__messageList">
        {messages.length === 0 && <li className="chat__empty">Chưa có tin nhắn nào. Hãy gửi lời chào!</li>}
        {messages.map(message => {
          const pendingInfo = pendingMessages.find(pending => pending.id === message.clientId);
          return (
            <li className={`chat__message${message.pending ? ' chat__message--pending' : ''}`} key={message.id}>
              <div className="chat__messageHeader">
                <span className="chat__author">{message.author}</span>
                <time className="chat__timestamp">{new Date(message.timestamp).toLocaleTimeString()}</time>
              </div>
              <p className="chat__text">{message.text}</p>
              {message.pending && (
                <p className="chat__status chat__status--pending">
                  Tin nhắn đang chờ gửi… {pendingInfo ? `(thử lại: ${pendingInfo.attempts})` : ''}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <form className="chat__form" onSubmit={handleSubmit}>
        <label className="chat__label">
          Tên hiển thị
          <input className="chat__input" onChange={event => setAuthor(event.target.value)} value={author} />
        </label>
        <label className="chat__label">
          Tin nhắn
          <textarea
            className="chat__textarea"
            onChange={event => setText(event.target.value)}
            placeholder="Nhập tin nhắn của bạn"
            rows={3}
            value={text}
          />
        </label>
        {submitError && <p className="chat__status chat__status--error">{submitError}</p>}
        <button className="button" disabled={sending} type="submit">
          {sending ? 'Đang gửi...' : 'Gửi'}
        </button>
      </form>
    </section>
  );
}

export default ChatPage;
