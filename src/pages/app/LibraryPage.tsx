import React, { useEffect, useState } from 'react';
import { BookOpen, Search, MessageSquare, Trash2, Clock, FileText, Download } from 'lucide-react';
import { ApiClient } from '../../lib/api.ts';

interface LibraryPageProps {
  navigate: (path: string) => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({ navigate }) => {
  const [conversations, setConversations] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'chats' | 'docs'>('chats');

  useEffect(() => {
    ApiClient.getConversations().then((res) => setConversations(res.conversations || []));
    ApiClient.getDocuments().then((res) => setDocuments(res.documents || []));
  }, []);

  const filteredChats = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  const filteredDocs = documents.filter((d) =>
    d.file_name.toLowerCase().includes(search.toLowerCase())
  );

  const handleDeleteDoc = async (id: string) => {
    if (!confirm('Delete document?')) return;
    await ApiClient.deleteDocument(id);
    setDocuments(documents.filter((d) => d.id !== id));
  };

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 text-[#A78BFA] text-xs font-semibold mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Encrypted Vault</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Personal Library & Vault</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Search, revisit, and manage your saved conversation sessions and ingested documents.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search vault..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#171725] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
          />
        </div>
      </div>

      {/* Toggle Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab('chats')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'chats'
              ? 'bg-[#8B5CF6] text-white shadow-md'
              : 'bg-[#171725] text-zinc-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Conversations ({conversations.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('docs')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'docs'
              ? 'bg-[#8B5CF6] text-white shadow-md'
              : 'bg-[#171725] text-zinc-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Ingested Documents ({documents.length})</span>
        </button>
      </div>

      {/* Content */}
      {activeTab === 'chats' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChats.map((c) => (
            <div
              key={c.id}
              onClick={() => {
                localStorage.setItem('klyro_active_conv', c.id);
                navigate('/app/chat');
              }}
              className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-500 mb-2 font-mono">
                  <span>{c.model_id}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(c.updated_at).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm line-clamp-2">{c.title}</h3>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-400">
                <span>{c.total_tokens || 0} tokens</span>
                <span className="text-[#A78BFA] font-medium">Open Session →</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((d) => (
            <div key={d.id} className="glass-panel rounded-2xl p-5 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#8B5CF6]" />
                  <span className="truncate">{d.file_name}</span>
                </span>
                <button
                  onClick={() => handleDeleteDoc(d.id)}
                  className="p-1 rounded text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-zinc-300 line-clamp-3 bg-[#080810] p-3 rounded-xl border border-white/5">
                {d.summary || 'Summary processing...'}
              </p>
              <div className="text-[10px] text-zinc-500 font-mono">
                Size: {(d.file_size_bytes / 1024).toFixed(1)} KB • Ingested: {new Date(d.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
