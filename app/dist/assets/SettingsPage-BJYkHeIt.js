import{f as L,e as z,r as n,j as e}from"./vendor-RYgIEELL.js";import{A}from"./AdminLayout-DDFjVk1_.js";import{aj as k,ak as S,al as C,am as E}from"./index-BROjPJkG.js";import"./badge-Cij7gpWM.js";import"./icons-DvyMi3S8.js";import"./db-api-BkCUij8E.js";const T={SMTP:"📧",SECURITY:"🔒",PAYMENT:"💳",GENERAL:"⚙️",SEO:"🔍",NOTIFICATION:"🔔",STORAGE:"🗄️",ANALYTICS:"📊"};function M(t){return T[t.toUpperCase()]??"🔧"}function w(t){return t==null?"":typeof t=="object"?JSON.stringify(t,null,2):String(t)}function R(t){const r=t.trim();if(r==="true")return!0;if(r==="false")return!1;if(r==="null")return null;const g=Number(r);if(!isNaN(g)&&r!=="")return g;try{return JSON.parse(r)}catch{return r}}const D=({setting:t,saving:r,onSave:g})=>{const[x,p]=n.useState(w(t.value)),[m,c]=n.useState(t.description??""),[o,y]=n.useState(t.is_secret),[d,l]=n.useState(!1),[h,f]=n.useState(!1);n.useEffect(()=>{p(w(t.value)),c(t.description??""),y(t.is_secret),f(!1)},[t]);const u=a=>{p(a),f(!0)},v=a=>{c(a),f(!0)},s=()=>{y(a=>!a),f(!0)},i=()=>{g(t.key,R(x),m||null,o),f(!1)},b=()=>{p(w(t.value)),c(t.description??""),y(t.is_secret),f(!1)},j=typeof t.value=="object"||typeof t.value=="string"&&t.value.length>80,N="••••••••••••••••";return e.jsxs("div",{className:"settings-row",children:[e.jsxs("div",{className:"settings-row-header",children:[e.jsxs("div",{className:"settings-key-group",children:[e.jsx("code",{className:"settings-key",children:t.key}),o&&e.jsx("span",{className:"badge badge-secret",children:"🔒 Secret"})]}),t.description&&e.jsx("p",{className:"settings-description",children:t.description})]}),e.jsxs("div",{className:"settings-row-body",children:[e.jsxs("div",{className:"settings-field",children:[e.jsx("label",{className:"settings-label",children:"Value"}),j?e.jsx("textarea",{className:"settings-input settings-textarea",value:o&&!d?N:x,onChange:a=>!(o&&!d)&&u(a.target.value),rows:4,placeholder:"Setting value..."}):e.jsx("input",{type:o&&!d?"password":"text",className:"settings-input",value:o&&!d?N:x,onChange:a=>!(o&&!d)&&u(a.target.value),placeholder:"Setting value..."}),o&&e.jsx("button",{type:"button",className:"settings-reveal-btn",onClick:()=>l(a=>!a),children:d?"🙈 Hide":"👁️ Reveal"})]}),e.jsxs("div",{className:"settings-field",children:[e.jsx("label",{className:"settings-label",children:"Description"}),e.jsx("input",{type:"text",className:"settings-input",value:m,onChange:a=>v(a.target.value),placeholder:"Optional description..."})]}),e.jsxs("div",{className:"settings-row-footer",children:[e.jsxs("label",{className:"settings-toggle-label",children:[e.jsx("input",{type:"checkbox",className:"settings-toggle",checked:o,onChange:s}),e.jsx("span",{className:"settings-toggle-text",children:"Mark as Secret"})]}),e.jsxs("div",{className:"settings-actions",children:[h&&e.jsx("button",{type:"button",className:"btn-ghost-sm",onClick:b,disabled:r,children:"Reset"}),e.jsx("button",{type:"button",className:`btn-save-sm ${h?"btn-save-active":""}`,onClick:i,disabled:r||!h,children:r?e.jsx("span",{className:"spinner-tiny"}):"💾 Save"})]})]})]}),e.jsxs("div",{className:"settings-meta",children:[e.jsxs("span",{children:["ID: ",t.id]}),e.jsxs("span",{children:["Updated: ",new Date(t.updated_at).toLocaleString()]})]})]})},_=()=>{const t=L(),{settings:r,loading:g,actionLoading:x,error:p,successMessage:m}=z(s=>s.settings),[c,o]=n.useState("ALL"),[y,d]=n.useState(null),[l,h]=n.useState("");n.useEffect(()=>{t(k())},[t]),n.useEffect(()=>{if(m){const s=setTimeout(()=>t(S()),3500);return()=>clearTimeout(s)}},[m,t]),n.useEffect(()=>{if(p){const s=setTimeout(()=>t(C()),5e3);return()=>clearTimeout(s)}},[p,t]);const f=n.useMemo(()=>["ALL",...Array.from(new Set(r.map(i=>i.group))).sort()],[r]),u=n.useMemo(()=>{let s=r;if(c!=="ALL"&&(s=s.filter(i=>i.group===c)),l.trim()){const i=l.toLowerCase();s=s.filter(b=>b.key.toLowerCase().includes(i)||(b.description??"").toLowerCase().includes(i)||b.group.toLowerCase().includes(i))}return s},[r,c,l]),v=n.useCallback((s,i,b,j)=>{d(s),t(E({key:s,data:{value:i,description:b,is_secret:j}})).finally(()=>d(null))},[t]);return e.jsxs(A,{children:[e.jsxs("div",{className:"settings-page",children:[e.jsxs("div",{className:"settings-page-header",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"settings-page-title",children:"⚙️ Platform Settings"}),e.jsx("p",{className:"settings-page-subtitle",children:"Manage global configuration for the BigGift platform."})]}),e.jsxs("button",{type:"button",className:"btn-refresh",onClick:()=>t(k()),disabled:g,children:[g?e.jsx("span",{className:"spinner-tiny"}):"🔄"," Refresh"]})]}),m&&e.jsxs("div",{className:"toast toast-success",children:[e.jsxs("span",{children:["✅ ",m]}),e.jsx("button",{onClick:()=>t(S()),children:"✕"})]}),p&&e.jsxs("div",{className:"toast toast-error",children:[e.jsxs("span",{children:["❌ ",p]}),e.jsx("button",{onClick:()=>t(C()),children:"✕"})]}),e.jsxs("div",{className:"settings-search-bar",children:[e.jsx("span",{className:"settings-search-icon",children:"🔍"}),e.jsx("input",{type:"text",className:"settings-search-input",placeholder:"Search settings by key, description or group…",value:l,onChange:s=>h(s.target.value)}),l&&e.jsx("button",{className:"settings-search-clear",onClick:()=>h(""),children:"✕"})]}),e.jsx("div",{className:"settings-tabs",children:f.map(s=>e.jsxs("button",{type:"button",className:`settings-tab ${c===s?"settings-tab-active":""}`,onClick:()=>o(s),children:[s!=="ALL"&&M(s)," ",s,e.jsx("span",{className:"settings-tab-count",children:s==="ALL"?r.length:r.filter(i=>i.group===s).length})]},s))}),g&&r.length===0?e.jsxs("div",{className:"settings-loading",children:[e.jsx("div",{className:"spinner"}),e.jsx("p",{children:"Loading settings…"})]}):u.length===0?e.jsx("div",{className:"settings-empty",children:e.jsxs("p",{children:["No settings found",l?` matching "${l}"`:"","."]})}):e.jsx("div",{className:"settings-list",children:u.map(s=>e.jsx(D,{setting:s,saving:y===s.key&&x,onSave:v},s.key))}),e.jsxs("div",{className:"settings-legend",children:[e.jsxs("span",{children:[e.jsx("strong",{children:u.length})," setting",u.length!==1?"s":""," ",c!=="ALL"?`in group "${c}"`:"total"]}),l&&e.jsxs("span",{children:[" · filtered by ",e.jsxs("em",{children:['"',l,'"']})]})]})]}),e.jsx("style",{children:`
        /* ── Page Layout ─────────────────────────────────────── */
        .settings-page {
          padding: 1.5rem 2rem 3rem;
          max-width: 960px;
          margin: 0 auto;
          font-family: 'Inter', system-ui, sans-serif;
        }

        .settings-page-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }

        .settings-page-title {
          font-size: 1.6rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 0.25rem;
        }

        .settings-page-subtitle {
          color: #64748b;
          font-size: 0.875rem;
          margin: 0;
        }

        .btn-refresh {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.45rem 1rem;
          border-radius: 8px;
          border: 1.5px solid #cbd5e1;
          background: #fff;
          color: #334155;
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .btn-refresh:hover:not(:disabled) {
          background: #f1f5f9;
          border-color: #94a3b8;
        }
        .btn-refresh:disabled { opacity: 0.6; cursor: not-allowed; }

        /* ── Toasts ──────────────────────────────────────────── */
        .toast {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem 1rem;
          border-radius: 10px;
          margin-bottom: 1rem;
          font-size: 0.875rem;
          font-weight: 500;
          animation: slideDown 0.25s ease;
        }
        .toast button {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 1rem;
          opacity: 0.6;
          transition: opacity 0.15s;
        }
        .toast button:hover { opacity: 1; }
        .toast-success {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #15803d;
        }
        .toast-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Search ──────────────────────────────────────────── */
        .settings-search-bar {
          position: relative;
          display: flex;
          align-items: center;
          margin-bottom: 1rem;
        }
        .settings-search-icon {
          position: absolute;
          left: 0.75rem;
          font-size: 1rem;
          pointer-events: none;
        }
        .settings-search-input {
          width: 100%;
          padding: 0.55rem 2.5rem 0.55rem 2.2rem;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          font-size: 0.875rem;
          color: #1e293b;
          background: #f8fafc;
          outline: none;
          transition: border-color 0.15s;
        }
        .settings-search-input:focus {
          border-color: #6366f1;
          background: #fff;
        }
        .settings-search-clear {
          position: absolute;
          right: 0.75rem;
          background: none;
          border: none;
          cursor: pointer;
          color: #94a3b8;
          font-size: 0.85rem;
          line-height: 1;
        }
        .settings-search-clear:hover { color: #475569; }

        /* ── Tabs ────────────────────────────────────────────── */
        .settings-tabs {
          display: flex;
          gap: 0.4rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
          padding-bottom: 0.75rem;
          border-bottom: 2px solid #f1f5f9;
        }
        .settings-tab {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.4rem 0.85rem;
          border-radius: 20px;
          border: 1.5px solid #e2e8f0;
          background: #fff;
          color: #475569;
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
        }
        .settings-tab:hover {
          background: #f1f5f9;
          border-color: #94a3b8;
        }
        .settings-tab-active {
          background: #6366f1;
          border-color: #6366f1;
          color: #fff;
        }
        .settings-tab-count {
          background: rgba(0,0,0,0.12);
          border-radius: 20px;
          padding: 0 0.4rem;
          font-size: 0.7rem;
          font-weight: 600;
        }
        .settings-tab-active .settings-tab-count {
          background: rgba(255,255,255,0.25);
        }

        /* ── Loading / Empty ─────────────────────────────────── */
        .settings-loading,
        .settings-empty {
          text-align: center;
          padding: 4rem 1rem;
          color: #94a3b8;
        }
        .spinner {
          width: 36px;
          height: 36px;
          border: 3px solid #e2e8f0;
          border-top-color: #6366f1;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          margin: 0 auto 1rem;
        }
        .spinner-tiny {
          display: inline-block;
          width: 14px;
          height: 14px;
          border: 2px solid rgba(255,255,255,0.4);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          vertical-align: middle;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Settings List ───────────────────────────────────── */
        .settings-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        /* ── Setting Row ─────────────────────────────────────── */
        .settings-row {
          background: #fff;
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          padding: 1.1rem 1.25rem 0.9rem;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .settings-row:hover {
          border-color: #a5b4fc;
          box-shadow: 0 2px 12px rgba(99,102,241,0.08);
        }

        .settings-row-header {
          margin-bottom: 0.9rem;
        }
        .settings-key-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
          margin-bottom: 0.3rem;
        }
        .settings-key {
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 0.82rem;
          color: #4f46e5;
          background: #eef2ff;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
          font-weight: 600;
        }
        .badge {
          font-size: 0.7rem;
          padding: 0.15rem 0.5rem;
          border-radius: 20px;
          font-weight: 600;
        }
        .badge-secret {
          background: #fff7ed;
          color: #c2410c;
          border: 1px solid #fed7aa;
        }
        .settings-description {
          font-size: 0.8rem;
          color: #64748b;
          margin: 0;
        }

        .settings-row-body {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .settings-field {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
          position: relative;
        }
        .settings-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .settings-input {
          padding: 0.5rem 0.75rem;
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          font-size: 0.875rem;
          color: #1e293b;
          background: #f8fafc;
          outline: none;
          transition: border-color 0.15s;
          font-family: inherit;
        }
        .settings-input:focus {
          border-color: #6366f1;
          background: #fff;
        }
        .settings-textarea {
          resize: vertical;
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 0.8rem;
        }
        .settings-reveal-btn {
          position: absolute;
          right: 0.6rem;
          bottom: 0.55rem;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 0.75rem;
          color: #6366f1;
          font-weight: 600;
        }
        .settings-reveal-btn:hover { text-decoration: underline; }

        .settings-row-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.5rem;
          padding-top: 0.25rem;
        }
        .settings-toggle-label {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          cursor: pointer;
          user-select: none;
        }
        .settings-toggle {
          accent-color: #6366f1;
          width: 14px;
          height: 14px;
        }
        .settings-toggle-text {
          font-size: 0.8rem;
          color: #475569;
          font-weight: 500;
        }

        .settings-actions {
          display: flex;
          gap: 0.5rem;
          align-items: center;
        }
        .btn-ghost-sm {
          padding: 0.35rem 0.8rem;
          border-radius: 6px;
          border: 1.5px solid #e2e8f0;
          background: #fff;
          color: #64748b;
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
        }
        .btn-ghost-sm:hover { background: #f1f5f9; }
        .btn-save-sm {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          padding: 0.35rem 0.9rem;
          border-radius: 6px;
          border: 1.5px solid #e2e8f0;
          background: #f1f5f9;
          color: #94a3b8;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: not-allowed;
          transition: all 0.15s;
        }
        .btn-save-active {
          background: #6366f1;
          border-color: #6366f1;
          color: #fff;
          cursor: pointer;
        }
        .btn-save-active:hover:not(:disabled) {
          background: #4f46e5;
          border-color: #4f46e5;
        }
        .btn-save-sm:disabled { opacity: 0.7; cursor: not-allowed; }

        /* ── Meta ────────────────────────────────────────────── */
        .settings-meta {
          display: flex;
          gap: 1.25rem;
          margin-top: 0.75rem;
          font-size: 0.72rem;
          color: #94a3b8;
          border-top: 1px solid #f1f5f9;
          padding-top: 0.5rem;
        }

        /* ── Legend ──────────────────────────────────────────── */
        .settings-legend {
          margin-top: 1.5rem;
          font-size: 0.8rem;
          color: #94a3b8;
          text-align: right;
        }
      `})]})};export{_ as default};
