
import { useState, useRef } from "react";
import {
  FileText, Upload, Mic, Paperclip, Sparkles,
  WandSparkles, Languages, Settings2, X,
  ChevronDown, FileImage, FileUp, CheckCircle2,
  LoaderCircle, Copy, Download, RotateCcw
} from "lucide-react";
import "./DocumentStudio.css";
import axios from "axios";

const templates = [
  { name: "Project Proposal", desc: "Create a structured project proposal.", icon: "📋" },
  { name: "Research Report", desc: "Generate an academic research report.", icon: "📚" },
  { name: "Business Letter", desc: "Write professional business correspondence.", icon: "✉️" },
  { name: "Meeting Minutes", desc: "Organize meeting discussions and decisions.", icon: "📝" },
  { name: "Resume / CV", desc: "Create a professional resume.", icon: "👤" },
  { name: "General Document", desc: "Start with a blank document.", icon: "📄" },
];

const initialSettings = {
  language: "English",
  tone: "Professional and engaging",
  audience: "General audience",
  structure: "",
  keywords: "",
  examples: "",
  context: "",
};

function DocumentStudio() {
  const [activeTab, setActiveTab] = useState("Generate");
  const [prompt, setPrompt] = useState("");
  const [settings, setSettings] = useState(initialSettings);
  const [selectedTemplate, setSelectedTemplate] = useState("Project Proposal");
  const [files, setFiles] = useState([]);
  const [enabled, setEnabled] = useState({
    language: false,
    tone: true,
    audience: true,
    structure: true,
    keywords: true,
    examples: false,
    context: true,
  });
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedContent, setGeneratedContent] = useState("");
  const fileInputRef = useRef(null);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSetting = (key) => {
    setEnabled((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    setFiles((prev) => [...prev, ...selected]);
    event.target.value = "";
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMessage("Speech recognition is not supported in this browser. Try Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setListening(true);
      setMessage("Listening... Speak your instructions.");
    };

    recognition.onresult = (event) => {
      let transcript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      setPrompt((prev) => {
        const separator = prev.trim() ? " " : "";
        return prev + separator + transcript;
      });
    };

    recognition.onerror = () => {
      setMessage("Voice input could not be completed. Please try again.");
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  
const handleGenerate = async () => {
  if (!prompt.trim() && files.length === 0) {
    setMessage("Please enter a prompt or upload a document.");
    return;
  }

  const request = {
    task: activeTab.toLowerCase(),
    template: selectedTemplate,
    prompt,
    files: files.map((file) => file.name),
    preferences: Object.fromEntries(
      Object.entries(settings).filter(([key]) => enabled[key])
    ),
  };

  try {
    setLoading(true);
    setMessage("Sending your request to AXIS AI...");

    const response = await axios.post(
      "http://127.0.0.1:8000/api/documents/generate",
      request
    );

    console.log("Backend response:", response.data);

setGeneratedContent(response.data.generated_content || "");
setMessage(response.data.message);
  } catch (error) {
    console.error("API error:", error);

    setMessage(
      error.response?.data?.detail ||
      "Could not connect to AXIS AI backend. Please check whether FastAPI is running."
    );
  } finally {
    setLoading(false);
  }
};
  const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(generatedContent);
    setMessage("Document copied to clipboard!");
  } catch (error) {
    setMessage("Unable to copy document.");
  }
};

const handleDownload = () => {
  const blob = new Blob([generatedContent], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "AXIS_AI_Generated_Document.txt";
  link.click();

  URL.revokeObjectURL(url);
};
  const renderPreference = (key, label, content) => (
    <div className="preference-item">
      <div className="preference-heading">
        <label>{label}</label>
        <button
          type="button"
          className={`toggle ${enabled[key] ? "active" : ""}`}
          onClick={() => toggleSetting(key)}
          aria-label={`Toggle ${label}`}
        >
          <span />
        </button>
      </div>
      {enabled[key] && (
        <div className="preference-control">{content}</div>
      )}
    </div>
  );

  return (
    <div className="document-studio">
      <header className="studio-header">
        <div>
          <div className="studio-breadcrumb">
            Workspace <span>/</span> Document Studio
          </div>
          <h1>Document Studio</h1>
          <p>Create, refine and transform documents with AI assistance.</p>
        </div>
        <div className="studio-header-icon">
          <FileText size={24} />
        </div>
      </header>

      <div className="studio-layout">
        {/* LEFT: Templates */}
        <aside className="template-panel">
          <div className="panel-heading">
            <h3>Document templates</h3>
            <span>Choose a starting point</span>
          </div>

          <div className="template-list">
            {templates.map((template) => (
              <button
                type="button"
                key={template.name}
                className={`template-card ${
                  selectedTemplate === template.name ? "selected" : ""
                }`}
                onClick={() => setSelectedTemplate(template.name)}
              >
                <span className="template-icon">{template.icon}</span>
                <span className="template-info">
                  <strong>{template.name}</strong>
                  <small>{template.desc}</small>
                </span>
                {selectedTemplate === template.name && (
                  <CheckCircle2 size={17} className="selected-check" />
                )}
              </button>
            ))}
          </div>

          <div className="template-tip">
            <Sparkles size={17} />
            <div>
              <strong>AI writing assistance</strong>
              <p>Select a template or describe your own document.</p>
            </div>
          </div>
        </aside>

        {/* CENTER: Prompt and files */}
        <main className="studio-main">
          <div className="studio-tabs">
            {[
              { name: "Generate", icon: <Sparkles size={16} /> },
              { name: "Refine", icon: <WandSparkles size={16} /> },
              { name: "Translate", icon: <Languages size={16} /> },
            ].map((tab) => (
              <button
                type="button"
                key={tab.name}
                className={activeTab === tab.name ? "tab active" : "tab"}
                onClick={() => setActiveTab(tab.name)}
              >
                {tab.icon}
                {tab.name}
              </button>
            ))}
          </div>

          <section className="prompt-card">
            <div className="section-title">
              <div>
                <h2>
                  {activeTab === "Generate"
                    ? "What would you like to create?"
                    : activeTab === "Refine"
                    ? "What would you like to improve?"
                    : "What would you like to translate?"}
                </h2>
                <p>
                  Give AXIS AI your instructions. Add files or use voice input.
                </p>
              </div>
              <Sparkles size={21} />
            </div>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                activeTab === "Generate"
                  ? "Example: Create a detailed project proposal for an AI-powered office automation platform. Include the objectives, methodology, timeline and expected outcomes..."
                  : activeTab === "Refine"
                  ? "Describe how you want the uploaded document to be improved..."
                  : "Enter the text and specify the target language..."
              }
            />

            <div className="prompt-toolbar">
              <div className="prompt-actions">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip size={17} /> Attach files
                </button>
                <button
                  type="button"
                  className={listening ? "recording" : ""}
                  onClick={startVoiceInput}
                >
                  <Mic size={17} />
                  {listening ? "Listening..." : "Voice input"}
                </button>
              </div>

              <span className="character-count">{prompt.length} characters</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              hidden
              multiple
              accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
              onChange={handleFiles}
            />
          </section>

          {files.length > 0 && (
            <section className="uploaded-files">
              <div className="uploaded-title">
                <span>Uploaded files ({files.length})</span>
                <FileUp size={17} />
              </div>

              {files.map((file, index) => (
                <div className="file-row" key={`${file.name}-${index}`}>
                  <FileImage size={19} />
                  <div>
                    <strong>{file.name}</strong>
                    <small>{(file.size / 1024).toFixed(1)} KB</small>
                  </div>
                  <button type="button" onClick={() => removeFile(index)}>
                    <X size={16} />
                  </button>
                </div>
              ))}
            </section>
          )}

          <section className="input-hint">
            <Upload size={19} />
            <div>
              <strong>Bring your documents to AXIS AI</strong>
              <p>
                Upload PDFs, Word files, text documents or scanned images.
                OCR processing will extract text from supported scanned files.
              </p>
            </div>
          </section>

          {message && (
            <div className="studio-message" role="status">
              {message}
            </div>
          )}
          {generatedContent && (
  <section className="generated-document">
    <div className="generated-header">
      <div>
        <h2>
          <FileText size={20} />
          Generated Document
        </h2>
        <p>Your document is ready. You can edit it below.</p>
      </div>

      <div className="generated-actions">
        <button type="button" onClick={handleCopy}>
          <Copy size={16} />
          Copy
        </button>

        <button type="button" onClick={handleDownload}>
          <Download size={16} />
          Download
        </button>
      </div>
    </div>

    <textarea
      className="generated-editor"
      value={generatedContent}
      onChange={(e) => setGeneratedContent(e.target.value)}
      spellCheck="true"
    />

    <div className="generated-footer">
      <span>
        {generatedContent.length} characters
      </span>

      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
      >
        <RotateCcw size={16} />
        Regenerate
      </button>
    </div>
  </section>
)}

          <button
            type="button"
            className="generate-button"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle className="spin" size={19} />
            ) : (
              <Sparkles size={19} />
            )}
            {loading ? "Preparing..." : `${activeTab} document`}
          </button>

          <p className="privacy-note">
            Your instructions and files will be processed securely by AXIS AI.
          </p>
        </main>

        {/* RIGHT: AI preferences */}
        <aside className="settings-panel">
          <div className="settings-heading">
            <div>
              <h3>AI preferences</h3>
              <p>Customize your document output.</p>
            </div>
            <Settings2 size={20} />
          </div>

          {renderPreference(
            "language",
            "Output language",
            <select
              value={settings.language}
              onChange={(e) => updateSetting("language", e.target.value)}
            >
              {["English", "Malayalam", "Hindi", "French", "German", "Spanish"].map(
                (item) => <option key={item}>{item}</option>
              )}
            </select>
          )}

          {renderPreference(
            "tone",
            "Tone & style",
            <select
              value={settings.tone}
              onChange={(e) => updateSetting("tone", e.target.value)}
            >
              {[
                "Professional and engaging",
                "Formal and academic",
                "Friendly and conversational",
                "Persuasive and compelling",
                "Technical and informative",
                "Simple and easy to understand",
                "Creative and expressive",
              ].map((item) => <option key={item}>{item}</option>)}
            </select>
          )}

          {renderPreference(
            "audience",
            "Target audience",
            <input
              value={settings.audience}
              onChange={(e) => updateSetting("audience", e.target.value)}
              placeholder="e.g. College students, managers..."
            />
          )}

          {renderPreference(
            "structure",
            "Structure / outline",
            <textarea
              className="small-textarea"
              value={settings.structure}
              onChange={(e) => updateSetting("structure", e.target.value)}
              placeholder={"Introduction\nMain sections\nConclusion"}
            />
          )}

          {renderPreference(
            "keywords",
            "Keywords",
            <textarea
              className="small-textarea"
              value={settings.keywords}
              onChange={(e) => updateSetting("keywords", e.target.value)}
              placeholder="Add important words or phrases..."
            />
          )}

          {renderPreference(
            "examples",
            "Examples / references",
            <textarea
              className="small-textarea"
              value={settings.examples}
              onChange={(e) => updateSetting("examples", e.target.value)}
              placeholder="Provide sample text or references..."
            />
          )}

          {renderPreference(
            "context",
            "Additional context",
            <textarea
              className="small-textarea"
              value={settings.context}
              onChange={(e) => updateSetting("context", e.target.value)}
              placeholder="Add background information or special instructions..."
            />
          )}

          <div className="settings-footer">
            <ChevronDown size={15} />
            Enable or disable individual preferences.
          </div>
        </aside>
      </div>
    </div>
  );
}

export default DocumentStudio;
