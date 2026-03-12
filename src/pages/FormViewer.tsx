import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

interface FormField {
  id: string;
  type: 'text' | 'textarea' | 'checkbox' | 'radio' | 'select' | 'date' | 'number';
  label: string;
  description?: string;
  required: boolean;
  options?: string[];
}

interface FormStyles {
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  primaryColor: string;
}

interface FormData {
  id: string;
  title: string;
  description: string;
  fields: FormField[];
  styles: FormStyles;
  isPublished?: boolean;
}

export default function FormViewer() {
  const { id } = useParams();
  const [form, setForm] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      fetchForm(id);
    }
  }, [id]);

  const fetchForm = async (formId: string) => {
    try {
      const res = await fetch(`/api/forms/${formId}`);
      if (res.ok) {
        const data = await res.json();
        setForm(data);
        
        // Initialize answers
        const initialAnswers: Record<string, any> = {};
        data.fields.forEach((field: FormField) => {
          if (field.type === 'checkbox') {
            initialAnswers[field.id] = [];
          } else {
            initialAnswers[field.id] = '';
          }
        });
        setAnswers(initialAnswers);
      }
    } catch (error) {
      console.error('Failed to fetch form', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (fieldId: string, value: any) => {
    setAnswers(prev => ({ ...prev, [fieldId]: value }));
    if (errors[fieldId]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldId];
        return newErrors;
      });
    }
  };

  const handleCheckboxChange = (fieldId: string, option: string, checked: boolean) => {
    setAnswers(prev => {
      const current = prev[fieldId] as string[] || [];
      if (checked) {
        return { ...prev, [fieldId]: [...current, option] };
      } else {
        return { ...prev, [fieldId]: current.filter(o => o !== option) };
      }
    });
    if (errors[fieldId]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldId];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    if (!form) return false;
    const newErrors: Record<string, string> = {};
    let isValid = true;

    form.fields.forEach(field => {
      if (field.required) {
        const value = answers[field.id];
        if (
          value === undefined || 
          value === null || 
          value === '' || 
          (Array.isArray(value) && value.length === 0)
        ) {
          newErrors[field.id] = 'This field is required';
          isValid = false;
        }
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !form) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/responses/${form.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      });

      if (res.ok) {
        setSubmitted(true);
      }
    } catch (error) {
      console.error('Failed to submit form', error);
      alert('Failed to submit form. Please try again.');
    } finally {
      setSubmitting(false);
    }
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
          <p className="text-neutral-500">The form you are looking for does not exist or has been deleted.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center p-4 transition-colors duration-500"
        style={{ 
          backgroundColor: form.styles.backgroundColor,
          fontFamily: form.styles.fontFamily 
        }}
      >
        <div 
          className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center"
          style={{ color: form.styles.textColor }}
        >
          <div className="flex justify-center mb-6">
            <CheckCircle2 size={64} style={{ color: form.styles.primaryColor }} />
          </div>
          <h2 className="text-3xl font-bold mb-4">Thank You!</h2>
          <p className="text-lg opacity-80">Your response has been successfully recorded.</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-500"
      style={{ 
        backgroundColor: form.styles.backgroundColor,
        fontFamily: form.styles.fontFamily 
      }}
    >
      <div className="max-w-3xl mx-auto">
        <form 
          onSubmit={handleSubmit}
          className="bg-white/80 backdrop-blur-md shadow-xl rounded-2xl overflow-hidden border border-white/20"
          style={{ color: form.styles.textColor }}
        >
          {/* Header */}
          <div 
            className="p-8 sm:p-10 border-b-4"
            style={{ borderBottomColor: form.styles.primaryColor }}
          >
            <h1 className="text-4xl font-bold mb-4 leading-tight">{form.title}</h1>
            {form.description && (
              <p className="text-lg opacity-80 whitespace-pre-wrap leading-relaxed">{form.description}</p>
            )}
          </div>

          {/* Fields */}
          <div className="p-8 sm:p-10 space-y-10">
            {form.fields.map((field) => (
              <div key={field.id} className="space-y-4">
                <div>
                  <label className="block text-lg font-medium">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  {field.description && (
                    <p className="text-sm opacity-70 mt-1">{field.description}</p>
                  )}
                </div>

                {field.type === 'text' && (
                  <input
                    type="text"
                    value={answers[field.id] || ''}
                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border bg-white/50 focus:bg-white transition-all outline-none focus:ring-2 ${
                      errors[field.id] ? 'border-red-500 focus:ring-red-200' : 'border-neutral-200'
                    }`}
                    style={{ '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                    placeholder="Your answer"
                  />
                )}

                {field.type === 'textarea' && (
                  <textarea
                    value={answers[field.id] || ''}
                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                    rows={4}
                    className={`w-full px-4 py-3 rounded-xl border bg-white/50 focus:bg-white transition-all outline-none focus:ring-2 resize-y ${
                      errors[field.id] ? 'border-red-500 focus:ring-red-200' : 'border-neutral-200'
                    }`}
                    style={{ '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                    placeholder="Your answer"
                  />
                )}

                {field.type === 'number' && (
                  <input
                    type="number"
                    value={answers[field.id] || ''}
                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border bg-white/50 focus:bg-white transition-all outline-none focus:ring-2 ${
                      errors[field.id] ? 'border-red-500 focus:ring-red-200' : 'border-neutral-200'
                    }`}
                    style={{ '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                    placeholder="Your answer"
                  />
                )}

                {field.type === 'date' && (
                  <input
                    type="date"
                    value={answers[field.id] || ''}
                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border bg-white/50 focus:bg-white transition-all outline-none focus:ring-2 ${
                      errors[field.id] ? 'border-red-500 focus:ring-red-200' : 'border-neutral-200'
                    }`}
                    style={{ '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                  />
                )}

                {field.type === 'radio' && (
                  <div className="space-y-3">
                    {field.options?.map((option, idx) => (
                      <label key={idx} className="flex items-center gap-3 p-3 rounded-xl border border-neutral-100 hover:bg-neutral-50 cursor-pointer transition-colors">
                        <input
                          type="radio"
                          name={field.id}
                          value={option}
                          checked={answers[field.id] === option}
                          onChange={(e) => handleInputChange(field.id, e.target.value)}
                          className="w-5 h-5 border-neutral-300 focus:ring-2"
                          style={{ color: form.styles.primaryColor, '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                        />
                        <span className="text-base">{option}</span>
                      </label>
                    ))}
                  </div>
                )}

                {field.type === 'checkbox' && (
                  <div className="space-y-3">
                    {field.options?.map((option, idx) => (
                      <label key={idx} className="flex items-center gap-3 p-3 rounded-xl border border-neutral-100 hover:bg-neutral-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          value={option}
                          checked={(answers[field.id] || []).includes(option)}
                          onChange={(e) => handleCheckboxChange(field.id, option, e.target.checked)}
                          className="w-5 h-5 rounded border-neutral-300 focus:ring-2"
                          style={{ color: form.styles.primaryColor, '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                        />
                        <span className="text-base">{option}</span>
                      </label>
                    ))}
                  </div>
                )}

                {field.type === 'select' && (
                  <select
                    value={answers[field.id] || ''}
                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border bg-white/50 focus:bg-white transition-all outline-none focus:ring-2 appearance-none ${
                      errors[field.id] ? 'border-red-500 focus:ring-red-200' : 'border-neutral-200'
                    }`}
                    style={{ '--tw-ring-color': form.styles.primaryColor } as React.CSSProperties}
                  >
                    <option value="" disabled>Select an option</option>
                    {field.options?.map((option, idx) => (
                      <option key={idx} value={option}>{option}</option>
                    ))}
                  </select>
                )}

                {errors[field.id] && (
                  <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-red-500 inline-block"></span>
                    {errors[field.id]}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="p-8 sm:p-10 bg-neutral-50/50 border-t border-neutral-100 flex justify-between items-center">
            <p className="text-sm opacity-60">Never submit passwords through this form.</p>
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3 rounded-xl text-white font-medium transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              style={{ backgroundColor: form.styles.primaryColor }}
            >
              {submitting ? 'Submitting...' : 'Submit Response'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
