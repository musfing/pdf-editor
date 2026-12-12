import { useCallback, useReducer } from 'react';

const uid = () => 'pg_' + Math.random().toString(36).slice(2, 9);
const MAX_HISTORY = 100;
const COALESCE_MS = 800; // perubahan beruntun pada anotasi yang sama (drag, mengetik) = 1 langkah undo
const UNDOABLE = new Set(['ADD_SOURCE', 'ROTATE', 'DELETE', 'MOVE', 'ADD_ANNOTATION', 'UPDATE_ANNOTATION', 'DELETE_ANNOTATION']);

const initial = { sources: [], pages: [], activePageId: null, selectedAnnotationId: null, past: [], future: [], lastEdit: null };
const snap = (s) => ({ pages: s.pages, activePageId: s.activePageId });

function core(state, action) {
  switch (action.type) {
    case 'RESET': return initial;
    case 'ADD_SOURCE': {
      const { source } = action;
      const newPages = Array.from({ length: source.numPages }, (_, i) => ({
        id: uid(), sourcePdfIndex: source.index, originalPageIndex: i, rotation: 0, annotations: [],
      }));
      return { ...state, sources: [...state.sources, source], pages: [...state.pages, ...newPages],
        activePageId: state.activePageId ?? newPages[0]?.id ?? null };
    }
    case 'SET_ACTIVE': return { ...state, activePageId: action.id, selectedAnnotationId: null };
    case 'ROTATE':
      return { ...state, pages: state.pages.map((p) => p.id === action.id ? { ...p, rotation: (p.rotation + action.delta + 360) % 360 } : p) };
    case 'DELETE': {
      if (state.pages.length <= 1) return state;
      const idx = state.pages.findIndex((p) => p.id === action.id);
      if (idx < 0) return state;
      const pages = state.pages.filter((p) => p.id !== action.id);
      const activePageId = state.activePageId === action.id ? (pages[idx] ?? pages[idx - 1]).id : state.activePageId;
      return { ...state, pages, activePageId, selectedAnnotationId: null };
    }
    case 'MOVE': {
      const from = state.pages.findIndex((p) => p.id === action.id);
      const to = Math.max(0, Math.min(action.to, state.pages.length - 1));
      if (from < 0 || from === to) return state;
      const pages = [...state.pages];
      const [item] = pages.splice(from, 1);
      pages.splice(to, 0, item);
      return { ...state, pages };
    }
    case 'ADD_ANNOTATION':
      return { ...state, selectedAnnotationId: action.annotation.id,
        pages: state.pages.map((p) => p.id === action.pageId ? { ...p, annotations: [...p.annotations, action.annotation] } : p) };
    case 'UPDATE_ANNOTATION':
      return { ...state, pages: state.pages.map((p) => p.id === action.pageId
        ? { ...p, annotations: p.annotations.map((a) => a.id === action.id ? { ...a, ...action.patch } : a) } : p) };
    case 'DELETE_ANNOTATION':
      return { ...state, selectedAnnotationId: null,
        pages: state.pages.map((p) => p.id === action.pageId ? { ...p, annotations: p.annotations.filter((a) => a.id !== action.id) } : p) };
    case 'SELECT_ANNOTATION': return { ...state, selectedAnnotationId: action.id };
    default: return state;
  }
}

function reducer(state, action) {
  if (action.type === 'UNDO') {
    if (!state.past.length) return state;
    const prev = state.past[state.past.length - 1];
    return { ...state, ...prev, selectedAnnotationId: null, lastEdit: null,
      past: state.past.slice(0, -1), future: [snap(state), ...state.future] };
  }
  if (action.type === 'REDO') {
    if (!state.future.length) return state;
    const [nextSnap, ...rest] = state.future;
    return { ...state, ...nextSnap, selectedAnnotationId: null, lastEdit: null,
      past: [...state.past, snap(state)], future: rest };
  }

  const next = core(state, action);
  if (next === state || !UNDOABLE.has(action.type)) return next;
  if (action.type === 'ADD_SOURCE' && state.pages.length === 0) return { ...next, past: [], future: [], lastEdit: null }; // dokumen awal

  const key = action.type === 'UPDATE_ANNOTATION' ? `u:${action.id}` : null;
  const coalesce = key && state.lastEdit?.key === key && action.t - state.lastEdit.t < COALESCE_MS;
  return {
    ...next,
    past: coalesce ? state.past : [...state.past, snap(state)].slice(-MAX_HISTORY),
    future: [],
    lastEdit: { key, t: action.t },
  };
}

export function useDocumentState() {
  const [state, raw] = useReducer(reducer, initial);
  const dispatch = useCallback((a) => raw({ ...a, t: Date.now() }), []);
  return [state, dispatch];
}
