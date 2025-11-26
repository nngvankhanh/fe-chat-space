import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <section className="page page--centered">
      <h1 className="page__title">React Chat Space</h1>
      <p className="page__subtitle">Bắt đầu một cuộc trò chuyện mới hoặc xem phiên gần nhất.</p>
      <Link className="button" to="/chat">
        Đi tới phòng chat
      </Link>
    </section>
  );
}

export default HomePage;
