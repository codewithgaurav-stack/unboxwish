import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.jpg';

const Home = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-[calc(100vh-73px)] bg-gradient-to-b from-purple-50 via-white to-white">
      <section className="max-w-5xl mx-auto px-6 py-20 text-center space-y-6">
        <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 text-xs font-semibold px-3.5 py-1.5 rounded-full uppercase tracking-wider">
          <img
            src={logo}
            alt="UnboxWish"
            className="h-4 w-4 rounded-full object-cover"
          />
          <span>Automated Surprise &amp; Time-Capsule Wishes</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
          Lock a Wish Today.{' '}
          <span className="text-purple-700">Unbox the Magic Later.</span>
        </h1>

        <p className="max-w-2xl mx-auto text-gray-600 text-base sm:text-lg leading-relaxed">
          Schedule heartfelt text, voice notes, or video capsules for birthdays,
          anniversaries, or future milestones. UnboxWish automatically delivers a
          time-locked surprise link right on schedule.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {isAuthenticated ? (
            <>
              <Link
                to="/create-wish"
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium shadow-sm transition"
              >
                Create a Wish
              </Link>
              <Link
                to="/dashboard"
                className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 px-6 py-3 rounded-xl font-medium transition"
              >
                Go to Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/register"
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium shadow-sm transition"
              >
                Start for Free
              </Link>
              <Link
                to="/login"
                className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 px-6 py-3 rounded-xl font-medium transition"
              >
                Login
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-2">
          <div className="text-2xl">📝🎙️🎥</div>
          <h2 className="text-lg font-bold text-gray-900">
            Text, Audio &amp; Video
          </h2>
          <p className="text-sm text-gray-600">
            Write a letter, record a voice note, or capture a video message—all
            safely stored on the cloud.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-2">
          <div className="text-2xl">⏳</div>
          <h2 className="text-lg font-bold text-gray-900">
            Exact Date &amp; Time Lock
          </h2>
          <p className="text-sm text-gray-600">
            Recipients see a live countdown until the exact scheduled moment when
            the wish unlocks.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-2">
          <div className="text-2xl">✉️</div>
          <h2 className="text-lg font-bold text-gray-900">
            Automated Email Delivery
          </h2>
          <p className="text-sm text-gray-600">
            Our scheduler checks every minute and emails the surprise link
            automatically when it is time.
          </p>
        </div>
      </section>
    </div>
  );
};

export default Home;