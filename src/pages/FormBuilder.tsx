import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { 
  Plus, Save, ArrowLeft, Settings, Layout, 
  Type, AlignLeft, CheckSquare, CircleDot, ChevronDown, Trash2, GripVertical, Share, Check, Calendar, Hash, Copy
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAuth } from '../context/AuthContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type FieldType = 'text' | 'textarea' | 'checkbox' | 'radio' | 'select' | 'date' | 'number';

interface FormField {
  id: string;
  type: FieldType;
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
  id?: string;
  title: string;
  description: string;
  fields: FormField[];
  styles: FormStyles;
  isPublished?: boolean;
}

const FIELD_TYPES: { type: FieldType; icon: React.ElementType; label: string }[] = [
  { type: 'text', icon: Type, label: 'Short Text' },
  { type: 'textarea', icon: AlignLeft, label: 'Long Text' },
  { type: 'number', icon: Hash, label: 'Number' },
  { type: 'date', icon: Calendar, label: 'Date' },
  { type: 'checkbox', icon: CheckSquare, label: 'Checkboxes' },
  { type: 'radio', icon: CircleDot, label: 'Multiple Choice' },
  { type: 'select', icon: ChevronDown, label: 'Dropdown' },
];

const FONTS = ['Inter', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Playfair Display'];

const PRESET_COLORS = {
  primary: ['#3b82f6', '#ef4444', '#10b981', '#8b5cf6', '#f97316', '#ec4899', '#14b8a6', '#000000'],
  background: ['#ffffff', '#f8fafc', '#f3f4f6', '#fffbeb', '#fef2f2', '#f0fdf4', '#f5f3ff', '#171717'],
  text: ['#000000', '#171717', '#334155', '#4b5563', '#1e1b4b', '#7f1d1d', '#14532d', '#ffffff']
};

interface SortableFieldItemProps {
  field: FormField;
  activeFieldId: string | null;
  setActiveFieldId: (id: string) => void;
  deleteField: (id: string) => void;
  duplicateField: (id: string) => void;
  updateField: (id: string, updates: Partial<FormField>) => void;
  formData: FormData;
}

const SortableFieldItem: React.FC<SortableFieldItemProps> = ({ 
  field, 
  activeFieldId, 
  setActiveFieldId, 
  deleteField, 
  duplicateField,
  updateField, 
  formData 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      onClick={() => setActiveFieldId(field.id)}
      className={cn(
        "relative p-6 rounded-xl border-2 transition-all cursor-pointer group bg-white/50 backdrop-blur-sm",
        activeFieldId === field.id ? "border-blue-500 shadow-sm" : "border-transparent hover:border-neutral-200"
      )}
    >
      {/* Drag Handle */}
      <div 
        {...attributes} 
        {...listeners}
        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-neutral-300 hover:text-neutral-500 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical size={20} />
      </div>

      {/* Active Field Controls */}
      {activeFieldId === field.id && (
        <div className="absolute -top-3 right-4 flex bg-white shadow-sm border border-neutral-200 rounded-lg overflow-hidden z-10">
          <button 
            onClick={(e) => { e.stopPropagation(); duplicateField(field.id); }}
            className="p-1.5 text-neutral-500 hover:bg-neutral-50 transition-colors border-r border-neutral-200"
            title="Duplicate Field"
          >
            <Copy size={16} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); deleteField(field.id); }}
            className="p-1.5 text-red-500 hover:bg-red-50 transition-colors"
            title="Delete Field"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}

      {/* Field Editor */}
      <div className="space-y-4 pl-6">
        <div className="flex items-start gap-4">
          <div className="flex-1 space-y-2">
            <input
              type="text"
              value={field.label}
              onChange={(e) => updateField(field.id, { label: e.target.value })}
              className="w-full text-base font-medium bg-transparent border-b border-transparent hover:border-neutral-200 focus:border-blue-500 outline-none px-0 py-1 transition-colors"
              placeholder="Question"
              style={{ color: formData.styles.textColor }}
            />
            <input
              type="text"
              value={field.description || ''}
              onChange={(e) => updateField(field.id, { description: e.target.value })}
              className="w-full text-sm bg-transparent border-b border-transparent hover:border-neutral-200 focus:border-blue-500 outline-none px-0 py-1 transition-colors opacity-70"
              placeholder="Description (optional)"
              style={{ color: formData.styles.textColor }}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-xs text-neutral-500 flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(e) => updateField(field.id, { required: e.target.checked })}
                className="rounded border-neutral-300 text-blue-500 focus:ring-blue-500"
              />
              Required
            </label>
          </div>
        </div>

        {/* Field Preview / Options Editor */}
        <div className="opacity-80 pointer-events-none">
          {field.type === 'text' && (
            <div className="border-b border-neutral-300 pb-2 w-1/2">Short answer text</div>
          )}
          {field.type === 'textarea' && (
            <div className="border-b border-neutral-300 pb-8 w-3/4">Long answer text</div>
          )}
          {field.type === 'number' && (
            <div className="border-b border-neutral-300 pb-2 w-1/3">Number</div>
          )}
          {field.type === 'date' && (
            <div className="border-b border-neutral-300 pb-2 w-1/3 flex items-center gap-2">
              <Calendar size={16} className="text-neutral-400" />
              <span>Month, day, year</span>
            </div>
          )}
        </div>

        {/* Options Editor for Choice Fields */}
        {['radio', 'checkbox', 'select'].includes(field.type) && (
          <div className="space-y-2 mt-4 pl-2">
            {field.options?.map((opt, optIdx) => (
              <div key={optIdx} className="flex items-center gap-3 group/opt">
                {field.type === 'radio' && <CircleDot size={16} className="text-neutral-400" />}
                {field.type === 'checkbox' && <CheckSquare size={16} className="text-neutral-400" />}
                {field.type === 'select' && <span className="text-neutral-400 text-sm">{optIdx + 1}.</span>}
                
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const newOpts = [...(field.options || [])];
                    newOpts[optIdx] = e.target.value;
                    updateField(field.id, { options: newOpts });
                  }}
                  className="flex-1 bg-transparent border-b border-transparent hover:border-neutral-200 focus:border-blue-500 outline-none text-sm py-1"
                  style={{ color: formData.styles.textColor }}
                />
                
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const newOpts = field.options?.filter((_, i) => i !== optIdx);
                    updateField(field.id, { options: newOpts });
                  }}
                  className="opacity-0 group-hover/opt:opacity-100 p-1 text-neutral-400 hover:text-red-500 transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            
            <div className="flex items-center gap-3 pt-2">
              {field.type === 'radio' && <CircleDot size={16} className="text-neutral-300" />}
              {field.type === 'checkbox' && <CheckSquare size={16} className="text-neutral-300" />}
              {field.type === 'select' && <span className="text-neutral-300 text-sm">{field.options?.length ? field.options.length + 1 : 1}.</span>}
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateField(field.id, { 
                    options: [...(field.options || []), `Option ${(field.options?.length || 0) + 1}`] 
                  });
                }}
                className="text-sm text-neutral-500 hover:text-neutral-800 transition-colors"
              >
                Add option
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FormBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'build' | 'design'>('build');
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const { token } = useAuth();

  const [formData, setFormData] = useState<FormData>({
    title: 'Untitled Form',
    description: '',
    fields: [],
    styles: {
      backgroundColor: '#ffffff',
      textColor: '#171717',
      fontFamily: 'Inter',
      primaryColor: '#3b82f6'
    }
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (id) {
      fetchForm(id);
    }
  }, [id]);

  const fetchForm = async (formId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/forms/${formId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFormData(data);
      }
    } catch (error) {
      console.error('Failed to fetch form', error);
    } finally {
      setLoading(false);
    }
  };

  const saveForm = async (publish = false) => {
    if (publish) setPublishing(true);
    else setSaving(true);
    
    try {
      const method = id ? 'PUT' : 'POST';
      const url = id ? `/api/forms/${id}` : '/api/forms';
      
      const payload = { ...formData };
      if (publish) {
        payload.isPublished = true;
      }
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const savedForm = await res.json();
        setFormData(savedForm);
        if (!id) {
          navigate(`/builder/${savedForm.id}`, { replace: true });
        }
        if (publish) {
          setShowPublishModal(true);
        }
      }
    } catch (error) {
      console.error('Failed to save form', error);
    } finally {
      setSaving(false);
      setPublishing(false);
    }
  };

  const addField = (type: FieldType) => {
    const newField: FormField = {
      id: uuidv4(),
      type,
      label: `New ${type} field`,
      required: false,
      options: ['checkbox', 'radio', 'select'].includes(type) ? ['Option 1'] : undefined
    };
    setFormData(prev => ({
      ...prev,
      fields: [...prev.fields, newField]
    }));
    setActiveFieldId(newField.id);
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    setFormData(prev => ({
      ...prev,
      fields: prev.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f)
    }));
  };

  const deleteField = (fieldId: string) => {
    setFormData(prev => ({
      ...prev,
      fields: prev.fields.filter(f => f.id !== fieldId)
    }));
    if (activeFieldId === fieldId) setActiveFieldId(null);
  };

  const duplicateField = (fieldId: string) => {
    setFormData(prev => {
      const fieldIndex = prev.fields.findIndex(f => f.id === fieldId);
      if (fieldIndex === -1) return prev;
      
      const fieldToDuplicate = prev.fields[fieldIndex];
      const newField = {
        ...fieldToDuplicate,
        id: uuidv4(),
      };
      
      const newFields = [...prev.fields];
      newFields.splice(fieldIndex + 1, 0, newField);
      
      setActiveFieldId(newField.id);
      
      return {
        ...prev,
        fields: newFields
      };
    });
  };

  const updateStyle = (key: keyof FormStyles, value: string) => {
    setFormData(prev => ({
      ...prev,
      styles: { ...prev.styles, [key]: value }
    }));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      setFormData((prev) => {
        const oldIndex = prev.fields.findIndex((f) => f.id === active.id);
        const newIndex = prev.fields.findIndex((f) => f.id === over.id);
        
        return {
          ...prev,
          fields: arrayMove(prev.fields, oldIndex, newIndex),
        };
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-neutral-100 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-neutral-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/')}
            className="p-2 hover:bg-neutral-100 rounded-full transition-colors"
          >
            <ArrowLeft size={20} className="text-neutral-600" />
          </button>
          <div className="flex bg-neutral-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('build')}
              className={cn(
                "px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2",
                activeTab === 'build' ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <Layout size={16} /> Build
            </button>
            <button
              onClick={() => setActiveTab('design')}
              className={cn(
                "px-4 py-1.5 text-sm font-medium rounded-md transition-colors flex items-center gap-2",
                activeTab === 'design' ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <Settings size={16} /> Design
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {id && (
            <a
              href={`/form/${id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-neutral-600 hover:text-neutral-900 px-3 py-2"
            >
              Preview
            </a>
          )}
          <button
            onClick={() => saveForm(false)}
            disabled={saving || publishing}
            className="bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium disabled:opacity-70"
          >
            {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-neutral-700"></div> : <Save size={16} />}
            Save Draft
          </button>
          <button
            onClick={() => saveForm(true)}
            disabled={saving || publishing}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium disabled:opacity-70"
          >
            {publishing ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Share size={16} />}
            Publish
          </button>
        </div>
      </header>

      {/* Publish Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4 mx-auto">
              <Check size={24} />
            </div>
            <h2 className="text-xl font-semibold text-center text-neutral-900 mb-2">Form Published!</h2>
            <p className="text-neutral-500 text-center text-sm mb-6">Your form is now live and ready to receive responses.</p>
            
            <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-3 flex items-center gap-3 mb-6">
              <input 
                type="text" 
                readOnly 
                value={`${window.location.origin}/form/${formData.id}`}
                className="flex-1 bg-transparent text-sm text-neutral-700 outline-none"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/form/${formData.id}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="shrink-0 bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-700 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
              >
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
            
            <button
              onClick={() => setShowPublishModal(false)}
              className="w-full bg-neutral-900 hover:bg-neutral-800 text-white py-2.5 rounded-lg font-medium transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-72 bg-white border-r border-neutral-200 flex flex-col shrink-0 overflow-y-auto">
          {activeTab === 'build' ? (
            <div className="p-4">
              <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">Add Fields</h3>
              <div className="grid grid-cols-1 gap-2">
                {FIELD_TYPES.map(({ type, icon: Icon, label }) => (
                  <button
                    key={type}
                    onClick={() => addField(type)}
                    className="flex items-center gap-3 p-3 rounded-xl border border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 transition-all text-left group"
                  >
                    <div className="bg-neutral-100 p-2 rounded-lg group-hover:bg-white transition-colors">
                      <Icon size={18} className="text-neutral-600" />
                    </div>
                    <span className="text-sm font-medium text-neutral-700">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-sm font-medium text-neutral-900 mb-3">Theme Colors</h3>
                <div className="space-y-6">
                  <div>
                    <label className="text-xs text-neutral-500 block mb-2">Primary Color</label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.primary.map(color => (
                        <button
                          key={color}
                          onClick={() => updateStyle('primaryColor', color)}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-transform hover:scale-110",
                            formData.styles.primaryColor === color ? "border-blue-500 scale-110 shadow-md" : "border-transparent shadow-sm"
                          )}
                          style={{ backgroundColor: color }}
                          title="Select color"
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-neutral-500 block mb-2">Background Color</label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.background.map(color => (
                        <button
                          key={color}
                          onClick={() => updateStyle('backgroundColor', color)}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-transform hover:scale-110",
                            formData.styles.backgroundColor === color ? "border-blue-500 scale-110 shadow-md" : "border-neutral-200 shadow-sm"
                          )}
                          style={{ backgroundColor: color }}
                          title="Select color"
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-neutral-500 block mb-2">Text Color</label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.text.map(color => (
                        <button
                          key={color}
                          onClick={() => updateStyle('textColor', color)}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-transform hover:scale-110",
                            formData.styles.textColor === color ? "border-blue-500 scale-110 shadow-md" : "border-transparent shadow-sm"
                          )}
                          style={{ backgroundColor: color }}
                          title="Select color"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="pt-4 border-t border-neutral-100">
                <h3 className="text-sm font-medium text-neutral-900 mb-3">Typography</h3>
                <div>
                  <label className="text-xs text-neutral-500 block mb-1">Font Family</label>
                  <select 
                    value={formData.styles.fontFamily}
                    onChange={(e) => updateStyle('fontFamily', e.target.value)}
                    className="w-full text-sm border border-neutral-200 rounded-md px-3 py-2 bg-white"
                  >
                    {FONTS.map(font => (
                      <option key={font} value={font} style={{ fontFamily: font }}>{font}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-8">
          <div 
            className="w-full max-w-3xl mx-auto rounded-2xl shadow-sm border border-neutral-200/50 overflow-hidden transition-all duration-300"
            style={{ 
              backgroundColor: formData.styles.backgroundColor,
              color: formData.styles.textColor,
              fontFamily: formData.styles.fontFamily
            }}
          >
            {/* Form Header */}
            <div className="p-8 border-b border-neutral-200/50">
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full text-3xl font-semibold bg-transparent border-none outline-none placeholder-opacity-50 focus:ring-0 p-0 mb-2"
                placeholder="Form Title"
                style={{ color: formData.styles.textColor }}
              />
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="w-full text-base bg-transparent border-none outline-none resize-none placeholder-opacity-50 focus:ring-0 p-0"
                placeholder="Form Description (optional)"
                rows={2}
                style={{ color: formData.styles.textColor, opacity: 0.8 }}
              />
            </div>

            {/* Form Fields */}
            <div className="p-6 space-y-4">
              {formData.fields.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-neutral-200 rounded-xl">
                  <p className="text-neutral-500">No fields added yet. Click a field type on the left to add one.</p>
                </div>
              ) : (
                <DndContext 
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext 
                    items={formData.fields.map(f => f.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {formData.fields.map((field) => (
                      <SortableFieldItem
                        key={field.id}
                        field={field}
                        activeFieldId={activeFieldId}
                        setActiveFieldId={setActiveFieldId}
                        deleteField={deleteField}
                        duplicateField={duplicateField}
                        updateField={updateField}
                        formData={formData}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
