import { useState } from 'react';
import { createChannel } from '../api';

const CreateChannelForm = ({ token, onCreated, compact = false }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Channel name must be at least 2 characters');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const { channel } = await createChannel(token, {
        name: trimmedName,
        description: description.trim(),
      });
      setName('');
      setDescription('');
      onCreated(channel);
    } catch (err) {
      setError(err.message || 'Could not create channel');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-2' : 'space-y-4'}>
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div>
        {!compact && (
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Personal Channel Name
          </label>
        )}
        <div className="flex items-center border border-slate-300 rounded-lg bg-white overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
          <span className="pl-3 pr-1 text-slate-400 text-sm select-none">#</span>
          <input
            type="text"
            className="w-full py-2 pr-3 text-sm focus:outline-none"
            placeholder={compact ? 'Personal channel name' : 'e.g. study-group, team-sync'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            disabled={submitting}
          />
        </div>
      </div>

      <div>
        {!compact && (
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Description (optional)
          </label>
        )}
        <input
          type="text"
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={compact ? 'Topic (optional)' : 'What is this channel for?'}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          disabled={submitting}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className={`w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg transition ${
          compact ? 'py-1.5 px-3 text-xs' : 'py-2.5 px-4 text-sm'
        }`}
      >
        {submitting ? 'Creating & Allotting Key...' : 'Create Personal Channel'}
      </button>
    </form>
  );
};

export default CreateChannelForm;
