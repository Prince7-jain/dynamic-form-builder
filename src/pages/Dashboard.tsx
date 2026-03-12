import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Copy, Eye, BarChart2, Share, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Form {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  isPublished?: boolean;
}

export default function Dashboard() {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formToDelete, setFormToDelete] = useState<string | null>(null);
  const { token, logout, user } = useAuth();

  useEffect(() => {
    if (token) {
      fetchForms();
    }
  }, [token]);

  const fetchForms = async () => {
    try {
      const res = await fetch('/api/forms', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch forms');
      const data = await res.json();
      setForms(data);
    } catch (error) {
      console.error('Failed to fetch forms', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteForm = async (id: string) => {
    try {
      await fetch(`/api/forms/${id}`, { 
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      setForms(forms.filter(f => f.id !== id));
      setFormToDelete(null);
    } catch (error) {
      console.error('Failed to delete form', error);
    }
  };

  const duplicateForm = async (id: string) => {
    try {
      const res = await fetch(`/api/forms/${id}/duplicate`, { 
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to duplicate form');
      const newForm = await res.json();
      setForms([newForm, ...forms]);
    } catch (error) {
      console.error('Failed to duplicate form', error);
    }
  };

  const copyLink = (id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/form/${id}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Forms</h1>
          <p className="text-neutral-500 mt-1">Manage your dynamic forms and responses.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-neutral-600 hidden sm:block">
            {user?.email}
          </div>
          <button
            onClick={logout}
            className="text-neutral-500 hover:text-neutral-900 transition-colors p-2 rounded-lg hover:bg-neutral-100"
            title="Log out"
          >
            <LogOut size={20} />
          </button>
          <Link
            to="/builder"
            className="bg-neutral-900 hover:bg-neutral-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus size={20} />
            Create Form
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900"></div>
        </div>
      ) : forms.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-neutral-200 shadow-sm">
          <div className="bg-neutral-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus size={24} className="text-neutral-400" />
          </div>
          <h3 className="text-lg font-medium text-neutral-900 mb-1">No forms yet</h3>
          <p className="text-neutral-500 mb-6">Create your first form to start collecting responses.</p>
          <Link
            to="/builder"
            className="bg-neutral-900 hover:bg-neutral-800 text-white px-4 py-2 rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <Plus size={20} />
            Create Form
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {forms.map(form => (
            <div key={form.id} className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 flex-grow">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-medium text-neutral-900 truncate pr-2">{form.title}</h3>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${form.isPublished ? 'bg-green-100 text-green-700' : 'bg-neutral-100 text-neutral-600'}`}>
                    {form.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <p className="text-sm text-neutral-500 line-clamp-2 mb-4">
                  {form.description || 'No description provided.'}
                </p>
                <div className="text-xs text-neutral-400">
                  Created {new Date(form.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div className="border-t border-neutral-100 bg-neutral-50 p-4 flex justify-between items-center">
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/builder/${form.id}`)}
                    className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 rounded-md transition-colors"
                    title="Edit Form"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => navigate(`/responses/${form.id}`)}
                    className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 rounded-md transition-colors"
                    title="View Responses"
                  >
                    <BarChart2 size={18} />
                  </button>
                  <a
                    href={`/form/${form.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 rounded-md transition-colors"
                    title="View Public Form"
                  >
                    <Eye size={18} />
                  </a>
                  <button
                    onClick={() => copyLink(form.id)}
                    className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 rounded-md transition-colors relative"
                    title="Copy Link"
                  >
                    <Share size={18} />
                    {copiedId === form.id && (
                      <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-neutral-900 text-white text-xs px-2 py-1 rounded">
                        Copied!
                      </span>
                    )}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => duplicateForm(form.id)}
                    className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 rounded-md transition-colors"
                    title="Duplicate Form"
                  >
                    <Copy size={18} />
                  </button>
                  <button
                    onClick={() => setFormToDelete(form.id)}
                    className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                    title="Delete Form"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {formToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
            <h2 className="text-xl font-semibold text-neutral-900 mb-2">Delete Form</h2>
            <p className="text-neutral-500 text-sm mb-6">
              Are you sure you want to delete this form? This action cannot be undone and all responses will be lost.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setFormToDelete(null)}
                className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteForm(formToDelete)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
