import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Table, FileText } from 'lucide-react';
import Papa from 'papaparse';
import { useAuth } from '../context/AuthContext';

interface FormField {
  id: string;
  type: string;
  label: string;
}

interface FormData {
  id: string;
  title: string;
  fields: FormField[];
}

interface ResponseData {
  id: string;
  formId: string;
  answers: Record<string, any>;
  submittedAt: string;
}

export default function ResponsesViewer() {
  const { id } = useParams();
  const [form, setForm] = useState<FormData | null>(null);
  const [responses, setResponses] = useState<ResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    if (id) {
      fetchData(id);
    }
  }, [id]);

  const fetchData = async (formId: string) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [formRes, responsesRes] = await Promise.all([
        fetch(`/api/forms/${formId}`, { headers }),
        fetch(`/api/responses/${formId}`, { headers })
      ]);

      if (formRes.ok && responsesRes.ok) {
        setForm(await formRes.json());
        setResponses(await responsesRes.json());
      }
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    if (!form || responses.length === 0) return;

    const headers = ['Submitted At', ...form.fields.map(f => f.label)];
    
    const data = responses.map(r => {
      const row: any[] = [new Date(r.submittedAt).toLocaleString()];
      form.fields.forEach(f => {
        const answer = r.answers[f.id];
        if (Array.isArray(answer)) {
          row.push(answer.join(', '));
        } else {
          row.push(answer || '');
        }
      });
      return row;
    });

    const csv = Papa.unparse({ fields: headers, data });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${form.title.replace(/\s+/g, '_')}_responses.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-neutral-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900"></div>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-neutral-50">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-neutral-900 mb-2">Form Not Found</h2>
          <Link to="/" className="text-blue-500 hover:underline">Return to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-neutral-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link 
              to="/"
              className="p-2 hover:bg-neutral-100 rounded-full transition-colors"
            >
              <ArrowLeft size={20} className="text-neutral-600" />
            </Link>
            <div>
              <h1 className="text-xl font-semibold text-neutral-900">{form.title}</h1>
              <p className="text-sm text-neutral-500">{responses.length} responses</p>
            </div>
          </div>
          <button
            onClick={downloadCSV}
            disabled={responses.length === 0}
            className="bg-neutral-900 hover:bg-neutral-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={16} />
            Download CSV
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto p-6">
        {responses.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-neutral-200 shadow-sm">
            <div className="bg-neutral-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText size={24} className="text-neutral-400" />
            </div>
            <h3 className="text-lg font-medium text-neutral-900 mb-1">No responses yet</h3>
            <p className="text-neutral-500">Share your form to start collecting responses.</p>
            <a
              href={`/form/${form.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 text-blue-500 hover:underline inline-block"
            >
              View Public Form
            </a>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="p-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider whitespace-nowrap">
                      Submitted At
                    </th>
                    {form.fields.map(field => (
                      <th key={field.id} className="p-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider whitespace-nowrap min-w-[150px]">
                        {field.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {responses.map(response => (
                    <tr key={response.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="p-4 text-sm text-neutral-500 whitespace-nowrap">
                        {new Date(response.submittedAt).toLocaleString()}
                      </td>
                      {form.fields.map(field => {
                        const answer = response.answers[field.id];
                        const displayValue = Array.isArray(answer) ? answer.join(', ') : answer;
                        return (
                          <td key={field.id} className="p-4 text-sm text-neutral-900">
                            {displayValue || <span className="text-neutral-300 italic">Empty</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
