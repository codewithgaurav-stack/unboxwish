import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
  const [wishes, setWishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const fetchWishes = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/wishes');
      const list = Array.isArray(data) ? data : data.wishes || [];
      setWishes(list);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load scheduled wishes.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishes();
  }, []);

  const getSlug = (wish) =>
    wish.uniqueSlug || wish.slug || wish.shareSlug || wish._id;

  const handleCopyLink = async (wish) => {
    const slug = getSlug(wish);
    const link = `${window.location.origin}/surprise/${encodeURIComponent(slug)}`;

    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(wish._id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      setError('Could not copy link automatically.');
    }
  };

  const handleDelete = async (id) => {
    if (deletingId) return;
    setDeletingId(id);
    setError('');

    try {
      await api.delete(`/wishes/${id}`);
      setWishes((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete wish.');
    } finally {
      setDeletingId('');
    }
  };

  const getStatusBadge = (wish) => {
    const status = wish.status;
    if (status === 'opened') {
      return {
        label: 'Opened',
        className: 'bg-purple-100 text-purple-700',
      };
    }
    if (status === 'sent' || status === 'delivered' || wish.isSent) {
      return {
        label: 'Sent',
        className: 'bg-green-100 text-green-700',
      };
    }
    if (status === 'failed') {
      return {
        label: 'Failed',
        className: 'bg-red-100 text-red-700',
      };
    }
    return {
      label: 'Scheduled',
      className: 'bg-amber-100 text-amber-700',
    };
  };

  const getWhatsAppBadge = (wish) => {
    const waStatus = wish.whatsappStatus;
    if (waStatus === 'sent') {
      return {
        label: 'WhatsApp Sent',
        className: 'bg-emerald-100 text-emerald-800',
      };
    }
    if (waStatus === 'failed') {
      return {
        label: 'WhatsApp Failed',
        className: 'bg-rose-100 text-rose-700',
      };
    }
    if (waStatus === 'skipped') {
      return {
        label: 'WhatsApp Skipped',
        className: 'bg-gray-100 text-gray-600',
      };
    }
    return {
      label: 'WhatsApp Pending',
      className: 'bg-sky-100 text-sky-700',
    };
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Your Scheduled Wishes
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Track delivery status, copy surprise links, or create a new capsule
          </p>
        </div>

        <Link
          to="/create-wish"
          className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium shadow-xs transition"
        >
          + Create New Wish
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-gray-500">
          Loading your wishes...
        </div>
      ) : wishes.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center space-y-4">
          <p className="text-gray-600 font-medium">
            You haven&apos;t scheduled any surprise wishes yet.
          </p>
          <Link
            to="/create-wish"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition"
          >
            Schedule Your First Wish
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {wishes.map((wish) => {
            const unlockAt =
              wish.scheduledAt ||
              wish.unlockAt ||
              wish.scheduledDate ||
              wish.deliverAt;
            const messageText = wish.textMessage || wish.message;
            const headingText =
              wish.occasion ||
              wish.title ||
              `Wish for ${wish.recipientName || 'Someone Special'}`;
            const badge = getStatusBadge(wish);
            const waBadge = wish.recipientPhone ? getWhatsAppBadge(wish) : null;
            const slug = getSlug(wish);

            return (
              <div
                key={wish._id}
                className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-gray-900">
                      {headingText}
                    </h2>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {waBadge && (
                        <span
                          title={wish.whatsappError || ''}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${waBadge.className}`}
                        >
                          {waBadge.label}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-gray-500">
                    To:{' '}
                    <span className="font-medium text-gray-700">
                      {wish.recipientName || 'Recipient'}
                    </span>{' '}
                    ({wish.recipientEmail})
                  </p>

                  {wish.recipientPhone && (
                    <p className="text-xs text-emerald-700 font-medium">
                      WhatsApp: {wish.recipientPhone}
                    </p>
                  )}

                  {wish.recipientPhone &&
                    wish.whatsappStatus === 'failed' &&
                    wish.whatsappError && (
                      <p className="text-xs text-rose-600">
                        WA Note: {wish.whatsappError}
                      </p>
                    )}

                  {unlockAt && (
                    <p className="text-xs text-purple-700 font-medium">
                      Unlocks: {new Date(unlockAt).toLocaleString()}
                    </p>
                  )}

                  {messageText && (
                    <p className="text-sm text-gray-600 line-clamp-2 pt-1">
                      {messageText}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(wish)}
                      className="text-xs font-medium text-purple-700 hover:underline cursor-pointer"
                    >
                      {copiedId === wish._id
                        ? 'Link Copied!'
                        : 'Copy Surprise Link'}
                    </button>

                    <Link
                      to={`/surprise/${slug}`}
                      className="text-xs font-medium text-gray-700 hover:underline"
                    >
                      Preview
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === wish._id}
                    onClick={() => handleDelete(wish._id)}
                    className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {deletingId === wish._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;