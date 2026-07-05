import React, { useState, useEffect } from "react";
import {
  Feather,
  BookOpen,
  Sparkles,
  Compass,
  Award,
  RotateCcw,
  FileText,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  Coffee,
  Check,
  Hourglass,
  Quote,
  Flame,
  Clock,
  Inbox,
  PenTool,
  MapPin,
  Heart
} from "lucide-react";
import { WRITING_PROMPTS } from "./constants";
import { FeedbackData, RevisionReviewData, ActionableStep } from "./types";

export default function App() {
  // Application State
  const [studentName, setStudentName] = useState<string>("Leo Maxwell");
  const [selectedPromptId, setSelectedPromptId] = useState<string>("clockwork");
  const [essayText, setEssayText] = useState<string>("");
  const [customPromptTitle, setCustomPromptTitle] = useState<string>("");
  
  // Stages: "draft" | "feedback" | "revise" | "celebrate"
  const [stage, setStage] = useState<"draft" | "feedback" | "revise" | "celebrate">("draft");
  
  // Feedback & Revision states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  
  // Revision stage states
  const [revisionText, setRevisionText] = useState<string>("");
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({
    0: false,
    1: false,
    2: false
  });
  
  // Verification states
  const [revisionReview, setRevisionReview] = useState<RevisionReviewData | null>(null);

  // Load starter sentence or reset when prompt changes
  useEffect(() => {
    if (stage === "draft") {
      const prompt = WRITING_PROMPTS.find(p => p.id === selectedPromptId);
      if (prompt) {
        setEssayText(prompt.starter);
      } else {
        setEssayText("");
      }
    }
  }, [selectedPromptId, stage]);

  const activePrompt = WRITING_PROMPTS.find(p => p.id === selectedPromptId);
  const promptTitle = activePrompt ? activePrompt.title : (customPromptTitle || "My Custom Adventure");

  // Helper: Count words
  const getWordCount = (text: string) => {
    const trimmed = text.trim();
    return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
  };

  const wordCount = getWordCount(essayText);
  const revisionWordCount = getWordCount(revisionText);

  // API Call: Submit draft to Oxford Mentor
  const handleGetFeedback = async () => {
    if (wordCount < 30) {
      setError("Pray, write a tiny bit more! Dr. Sterling requires at least 30 words to properly analyze your prose.");
      return;
    }
    setError(null);
    setIsLoading(true);
    setLoadingStep("Dr. Julian is lighting his study oil lamp...");
    
    // Whimsical step loading indicator
    const steps = [
      "Dr. Julian is lighting his study oil lamp...",
      "Pouring a cup of piping hot Earl Grey tea...",
      "Dipping his steel-nibbed feather quill in deep indigo ink...",
      "Carefully analyzing your story's adjectives and atmosphere...",
      "Crafting three perfect improvement steps just for you..."
    ];
    
    let stepIdx = 0;
    const interval = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      setLoadingStep(steps[stepIdx]);
    }, 2800);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalText: essayText,
          promptUsed: activePrompt ? activePrompt.title : customPromptTitle
        })
      });

      if (!response.ok) {
        throw new Error("Oh dear, the Oxford servers seem to have lost a page! Please try again.");
      }

      const data = await response.json();
      if (data.success && data.feedback) {
        setFeedback(data.feedback);
        // Pre-fill the revision box with the original draft so they can edit it
        setRevisionText(essayText);
        setStage("feedback");
        setActiveStepIndex(0);
      } else {
        throw new Error(data.error || "A mystery error has occurred.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please check your connection and try again.");
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  // API Call: Verify Revised Story
  const handleVerifyRevision = async () => {
    if (revisionWordCount < 30) {
      setError("Please do not shorten your wonderful story! It needs to be at least 30 words.");
      return;
    }
    setError(null);
    setIsLoading(true);
    setLoadingStep("Dr. Julian is reviewing your revised manuscript...");
    
    const steps = [
      "Dr. Julian is reviewing your revised manuscript...",
      "Comparing original and revised sentences side-by-side...",
      "Checking your progress against the three academic steps...",
      "Sipping a celebratory spot of tea...",
      "Signing your Junior Scholar Certificate with shiny gold wax..."
    ];
    
    let stepIdx = 0;
    const interval = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      setLoadingStep(steps[stepIdx]);
    }, 2800);

    try {
      const response = await fetch("/api/verify-revision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalText: essayText,
          revisionText: revisionText,
          stepsGiven: feedback?.actionableSteps.map(s => ({
            title: s.title,
            howToApply: s.howToApply
          }))
        })
      });

      if (!response.ok) {
        throw new Error("The Oxford Post Office missed the delivery! Please try again.");
      }

      const data = await response.json();
      if (data.success && data.review) {
        setRevisionReview(data.review);
        setStage("celebrate");
      } else {
        throw new Error(data.error || "A revision review error has occurred.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during verification. Please try again.");
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  // Reset to Stage 1 for a new story
  const handleReset = () => {
    setStage("draft");
    setFeedback(null);
    setRevisionReview(null);
    setRevisionText("");
    setCompletedSteps({ 0: false, 1: false, 2: false });
    setError(null);
  };

  // Helper to render text with highlights for Stage 2 & 3
  const renderManuscriptWithHighlights = (fullText: string, activeStep: ActionableStep | null) => {
    const beforeSnippet = activeStep?.exampleComparison?.before;
    
    if (!beforeSnippet || !fullText.toLowerCase().includes(beforeSnippet.toLowerCase())) {
      return (
        <div className="font-story text-lg leading-relaxed text-slate-700 whitespace-pre-wrap font-serif">
          {fullText}
        </div>
      );
    }

    // Case-insensitive search & split
    const index = fullText.toLowerCase().indexOf(beforeSnippet.toLowerCase());
    const firstPart = fullText.substring(0, index);
    const matchedPart = fullText.substring(index, index + beforeSnippet.length);
    const lastPart = fullText.substring(index + beforeSnippet.length);

    return (
      <div className="font-story text-lg leading-relaxed text-slate-700 whitespace-pre-wrap font-serif">
        {firstPart}
        <span 
          id="manuscript-highlight-span"
          className="bg-amber-100 border-b-2 border-amber-500 px-1 py-0.5 text-slate-950 font-medium rounded transition-all duration-500 shadow-sm animate-pulse cursor-pointer relative group inline"
          title="Click to view step advice"
        >
          {matchedPart}
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-0.5 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none font-sans uppercase tracking-wider">
            Dr. Julian's Target Area
          </span>
        </span>
        {lastPart}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col text-slate-800 font-sans selection:bg-amber-100">
      
      {/* HEADER SECTION */}
      <nav id="app-header" className="h-16 bg-white border-b border-stone-200 px-6 md:px-12 flex items-center justify-between shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-slate-900 flex items-center justify-center rounded">
            <span className="text-white font-serif text-xl font-bold">O</span>
          </div>
          <div>
            <h1 className="text-md md:text-lg font-semibold tracking-tight text-slate-900">
              Oxford Creative Writing Mentor
            </h1>
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
              Grade 6 Ink & Quill Edition
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Active Scholar</p>
            <input 
              id="student-name-input"
              type="text" 
              value={studentName}
              onChange={(e) => setStudentName(e.target.value || "Young Writer")}
              className="text-sm font-semibold text-slate-800 bg-transparent hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-300 rounded px-1.5 py-0.5 text-right font-sans transition-all w-32"
              placeholder="Your Name"
              title="Click to change name"
            />
          </div>
          <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center border border-stone-200 shadow-inner shrink-0">
            <span className="text-xs font-bold text-slate-700">
              {studentName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "LM"}
            </span>
          </div>
        </div>
      </nav>

      {/* CORE CONTENT LAYOUT */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Error Notification Toast */}
        {error && (
          <div id="error-banner" className="bg-rose-50 border-b border-rose-200 text-rose-800 px-8 py-3 text-sm flex items-center justify-between animate-fadeIn shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              <p className="font-medium">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="text-rose-400 hover:text-rose-700 text-xs font-semibold uppercase tracking-wider"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* LOADING SCREEN CONTAINER */}
        {isLoading ? (
          <div id="loading-screen" className="flex-1 flex flex-col items-center justify-center bg-stone-50 p-8">
            <div className="max-w-md w-full text-center space-y-8 animate-pulse">
              <div className="relative inline-block">
                <div className="w-24 h-24 rounded-full bg-white border border-stone-200 flex items-center justify-center shadow-md">
                  <Feather className="w-10 h-10 text-slate-700 animate-bounce" />
                </div>
                <span className="absolute bottom-0 right-1 w-6 h-6 rounded-full bg-slate-950 flex items-center justify-center text-white border border-stone-50 text-[10px]">
                  ✎
                </span>
              </div>
              
              <div className="space-y-3">
                <h3 className="font-serif text-2xl italic text-slate-900">Dr. Sterling is evaluating...</h3>
                <div className="h-1.5 w-48 bg-stone-200 rounded-full mx-auto overflow-hidden">
                  <div className="h-full bg-slate-900 animate-infiniteProgress rounded-full"></div>
                </div>
                <p className="text-xs text-stone-500 font-mono italic tracking-wide mt-2">
                  "{loadingStep}"
                </p>
              </div>

              <div className="bg-white border border-stone-200 p-6 rounded-lg text-left shadow-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1">
                  <Coffee className="w-3.5 h-3.5 text-slate-400" /> Oxford Tutorial Factoid
                </p>
                <p className="text-xs text-slate-600 leading-relaxed italic">
                  In Oxford University, creative writing students meet their tutors face-to-face over tea to talk about characters and story shapes, rather than just getting simple letter grades. This helps them find their own creative voice!
                </p>
              </div>
            </div>
          </div>
        ) : (
          
          /* STAGE 1: THE DRAFTING CHAMBER */
          stage === "draft" && (
            <div id="stage-draft-view" className="flex-1 flex flex-col lg:flex-row overflow-hidden">
              
              {/* Left Column: Prompts & Guides */}
              <aside className="w-full lg:w-2/5 bg-stone-100 border-b lg:border-b-0 lg:border-r border-stone-200 p-6 md:p-10 flex flex-col overflow-y-auto shrink-0">
                <div className="space-y-6">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                      Start Your Journey
                    </span>
                    <h2 className="text-2xl md:text-3xl font-serif text-slate-900 font-semibold italic">
                      Pick a Magical Prompt
                    </h2>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                      Every great book starts with a spark of adventure. Select one of our Oxford writing quests, use our helpful starting sentence, or write from your own imagination!
                    </p>
                  </div>

                  {/* PROMPT SELECTORS */}
                  <div className="space-y-3">
                    {WRITING_PROMPTS.map((prompt) => {
                      const isSelected = selectedPromptId === prompt.id;
                      return (
                        <button
                          key={prompt.id}
                          id={`prompt-select-${prompt.id}`}
                          onClick={() => {
                            setSelectedPromptId(prompt.id);
                            setError(null);
                          }}
                          className={`w-full text-left p-4 rounded-lg border transition-all relative overflow-hidden group ${
                            isSelected
                              ? "bg-white border-slate-900 shadow-md"
                              : "bg-white/60 border-stone-200 hover:bg-white hover:border-stone-300"
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-0 left-0 w-1 h-full bg-slate-900"></div>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5 mb-1">
                                {prompt.id === "clockwork" && <Clock className="w-3.5 h-3.5 text-slate-600" />}
                                {prompt.id === "compass" && <Compass className="w-3.5 h-3.5 text-slate-600" />}
                                {prompt.id === "bakery" && <Flame className="w-3.5 h-3.5 text-slate-600" />}
                                <h4 className="text-sm font-semibold text-slate-900">
                                  {prompt.title}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed font-sans line-clamp-2">
                                {prompt.description}
                              </p>
                            </div>
                            <span className={`text-[10px] font-bold uppercase shrink-0 transition-opacity ${
                              isSelected ? "text-slate-800" : "text-slate-400 opacity-60 group-hover:opacity-100"
                            }`}>
                              {isSelected ? "Active Quest" : "Choose"}
                            </span>
                          </div>
                        </button>
                      );
                    })}

                    {/* Custom Prompt Toggle */}
                    <button
                      id="prompt-select-custom"
                      onClick={() => {
                        setSelectedPromptId("custom");
                        setError(null);
                      }}
                      className={`w-full text-left p-4 rounded-lg border transition-all relative overflow-hidden group ${
                        selectedPromptId === "custom"
                          ? "bg-white border-slate-900 shadow-md"
                          : "bg-white/60 border-stone-200 hover:bg-white hover:border-stone-300"
                      }`}
                    >
                      {selectedPromptId === "custom" && (
                        <div className="absolute top-0 left-0 w-1 h-full bg-slate-900"></div>
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5 mb-1">
                            <PenTool className="w-3.5 h-3.5 text-slate-600" />
                            <h4 className="text-sm font-semibold text-slate-900">
                              Write on Your Own Subject
                            </h4>
                          </div>
                          {selectedPromptId === "custom" ? (
                            <input
                              id="custom-prompt-title-input"
                              type="text"
                              value={customPromptTitle}
                              onChange={(e) => setCustomPromptTitle(e.target.value)}
                              placeholder="Name your custom adventure..."
                              className="w-full text-xs bg-stone-50 border border-stone-200 rounded px-2 py-1 mt-1 focus:outline-none focus:ring-1 focus:ring-stone-400 font-sans"
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            <p className="text-xs text-slate-500 leading-relaxed">
                              Choose your own custom story setting, theme, or class essay topic!
                            </p>
                          )}
                        </div>
                        <span className={`text-[10px] font-bold uppercase shrink-0 ${
                          selectedPromptId === "custom" ? "text-slate-800" : "text-slate-400"
                        }`}>
                          {selectedPromptId === "custom" ? "Active" : "Choose"}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Whimsical Oxford Tutorial Corner */}
                  <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-5">
                    <p className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" /> The Golden Rule of Writing
                    </p>
                    <p className="text-xs text-stone-700 leading-relaxed italic">
                      "A story does not need to be long to be legendary, young scholar. It merely needs to paint with words. Focus on the sounds, smells, and feelings of your main character!"
                    </p>
                    <p className="text-[10px] text-stone-400 text-right mt-2 font-medium">
                      — Dr. Julian Sterling, Oxford Fellow
                    </p>
                  </div>
                </div>
              </aside>

              {/* Right Column: Writing Slate */}
              <main className="flex-1 p-6 md:p-10 flex flex-col overflow-y-auto bg-white">
                <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col">
                  
                  {/* Slate Heading Area */}
                  <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2 shrink-0">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
                        Manuscript Slate
                      </span>
                      <h3 className="text-2xl font-serif text-slate-900 italic font-semibold">
                        {promptTitle}
                      </h3>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono text-stone-400">
                      <p>Author: <span className="text-slate-700 font-sans font-medium">{studentName}</span></p>
                      <p>Words: <span className={`font-bold font-sans ${wordCount >= 30 ? "text-emerald-600" : "text-amber-600"}`}>{wordCount}</span> / 30 min</p>
                    </div>
                  </div>

                  {/* Starter sentence tip for those who reset or clear */}
                  {selectedPromptId !== "custom" && essayText === "" && (
                    <button
                      id="use-starter-btn"
                      onClick={() => {
                        const originalStarter = WRITING_PROMPTS.find(p => p.id === selectedPromptId)?.starter;
                        if (originalStarter) setEssayText(originalStarter);
                      }}
                      className="text-xs text-slate-500 bg-stone-100 hover:bg-stone-200 border border-stone-200 px-3 py-1.5 rounded mb-3 flex items-center gap-1.5 self-start transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" /> Load the Starter Sentence
                    </button>
                  )}

                  {/* WRITING PAD */}
                  <div className="flex-1 min-h-[300px] border border-stone-200 rounded-lg p-6 md:p-8 relative bg-stone-50/50 shadow-inner flex flex-col">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-slate-900 rounded-t-lg"></div>
                    
                    <textarea
                      id="essay-textarea"
                      value={essayText}
                      onChange={(e) => {
                        setEssayText(e.target.value);
                        if (error) setError(null);
                      }}
                      className="w-full flex-1 bg-transparent border-none resize-none font-serif text-base md:text-lg leading-relaxed text-slate-700 focus:outline-none focus:ring-0 whitespace-pre-wrap font-story"
                      placeholder="Once upon a time in a faraway classroom..."
                      title="Write your story here"
                    />

                    {/* Quality Guidance Footer inside Notepad */}
                    <div className="border-t border-stone-200/80 pt-4 mt-4 flex flex-col sm:flex-row justify-between items-center gap-3">
                      <p className="text-[11px] text-stone-400 italic">
                        {wordCount < 30 ? (
                          <span>Keep writing! Add {30 - wordCount} more words to unlock Dr. Sterling's ink.</span>
                        ) : (
                          <span className="text-emerald-600 font-medium flex items-center gap-1">
                            <Check className="w-3 h-3" /> Fully unlocked! Dr. Sterling's study is ready to review.
                          </span>
                        )}
                      </p>
                      
                      {/* SUBMIT BUTTON */}
                      <button
                        id="submit-draft-btn"
                        onClick={handleGetFeedback}
                        disabled={wordCount < 30}
                        className={`px-6 py-2.5 rounded text-xs font-bold uppercase tracking-[0.15em] transition-all flex items-center gap-2 ${
                          wordCount >= 30
                            ? "bg-slate-900 text-white shadow-md hover:bg-slate-800 cursor-pointer"
                            : "bg-stone-200 text-stone-400 cursor-not-allowed"
                        }`}
                      >
                        <Feather className="w-3.5 h-3.5" /> Deliver Draft to Mentor
                      </button>
                    </div>
                  </div>

                </div>
              </main>

            </div>
          )
        )}

        {/* STAGE 2: THE ROADMAP & HIGHLIGHT AREA */}
        {!isLoading && stage === "feedback" && feedback && (
          <div id="stage-feedback-view" className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            
            {/* Left Main Pane: Original Draft with Highlighting */}
            <main className="w-full lg:w-3/5 p-6 md:p-10 flex flex-col overflow-y-auto bg-stone-50 shrink-0 lg:shrink">
              <div className="max-w-2xl w-full mx-auto space-y-6">
                
                {/* Section Header */}
                <div className="flex justify-between items-end border-b border-stone-200 pb-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
                      Submitted Manuscript
                    </span>
                    <h3 className="text-3xl font-serif italic text-slate-900">
                      {promptTitle}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-stone-400 font-mono">Word Count: {wordCount}</p>
                    <p className="text-xs text-slate-500">Draft version 1.0</p>
                  </div>
                </div>

                {/* ESSAY MANUSCRIPT VIEWER CARD */}
                <div className="bg-white border border-stone-200 shadow-md rounded-lg p-8 md:p-12 relative overflow-hidden">
                  {/* Decorative corner accent */}
                  <div className="absolute top-0 right-0 w-16 h-16 pointer-events-none overflow-hidden">
                    <div className="absolute top-[-25px] right-[-25px] w-[50px] h-[50px] bg-amber-100 rotate-45 border-b border-amber-200"></div>
                  </div>

                  {/* Render text, highlighting active step snippet */}
                  <div className="space-y-4">
                    {renderManuscriptWithHighlights(
                      essayText,
                      feedback.actionableSteps[activeStepIndex]
                    )}
                  </div>
                  
                  {/* Hover explanation bar below story */}
                  {feedback.actionableSteps[activeStepIndex] && (
                    <div className="mt-8 pt-6 border-t border-stone-100 bg-amber-50/40 p-4 rounded-lg border border-amber-100">
                      <p className="text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-1">
                        Highlighted Sentence Workshop
                      </p>
                      <p className="text-sm font-serif italic text-slate-800 leading-relaxed">
                        "{feedback.actionableSteps[activeStepIndex].exampleComparison.before}"
                      </p>
                      <p className="text-xs text-slate-600 leading-normal mt-2">
                        {feedback.actionableSteps[activeStepIndex].exampleComparison.explanation}
                      </p>
                    </div>
                  )}
                </div>

                {/* Oxford Tip Corner */}
                <div className="bg-stone-100 border border-stone-200 p-5 rounded-lg flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-white shrink-0 shadow-sm mt-0.5">
                    <Quote className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                      Dr. Sterling's Whimsical Quill Tip
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed font-serif italic">
                      "{feedback.overallOxfordTip}"
                    </p>
                  </div>
                </div>

              </div>
            </main>

            {/* Right Panel: Dr. Julian Sterling's Interactive Roadmap */}
            <aside className="w-full lg:w-2/5 bg-white border-t lg:border-t-0 lg:border-l border-stone-200 p-6 md:p-8 flex flex-col overflow-y-auto shadow-xl z-10">
              
              {/* Expert Profile */}
              <div className="bg-stone-50 border border-stone-200 p-4 rounded-lg flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded bg-slate-900 flex items-center justify-center shrink-0 shadow">
                  <Feather className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Feedback From</p>
                  <p className="text-sm font-semibold text-slate-900 leading-tight">Dr. Julian Sterling</p>
                  <p className="text-[11px] text-stone-500 font-serif italic">Oxford Writing Fellow & Literary Coach</p>
                </div>
              </div>

              {/* The Spark */}
              <div className="mb-6 space-y-2">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> The Golden Spark
                </h4>
                <div className="bg-amber-50/55 border border-amber-100 p-4 rounded-lg">
                  <p className="text-xs text-slate-700 leading-relaxed font-serif italic">
                    "{feedback.spark}"
                  </p>
                </div>
              </div>

              {/* Actionable Improvement Roadmap */}
              <div className="flex-1 space-y-4 mb-6">
                <div className="flex justify-between items-center">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Your 3 Actionable Steps
                  </h4>
                  <p className="text-[10px] text-slate-400 italic">Click steps to preview draft highlights</p>
                </div>
                
                <div className="space-y-3">
                  {feedback.actionableSteps.map((step, idx) => {
                    const isActive = activeStepIndex === idx;
                    return (
                      <button
                        key={idx}
                        id={`step-card-${idx}`}
                        onClick={() => setActiveStepIndex(idx)}
                        className={`w-full text-left bg-stone-50/50 border rounded-lg p-4 transition-all relative overflow-hidden group ${
                          isActive
                            ? "bg-white border-slate-900 shadow-md"
                            : "border-stone-200 hover:bg-stone-50 hover:border-stone-300"
                        }`}
                      >
                        {isActive && (
                          <div className="absolute top-0 left-0 w-1 h-full bg-slate-900"></div>
                        )}
                        <div className="flex justify-between items-start mb-1.5">
                          <span className={`text-[10px] font-bold uppercase ${isActive ? "text-slate-800" : "text-stone-400"}`}>
                            Step {idx + 1}
                          </span>
                          {isActive && (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded">
                              Target Highlight Active
                            </span>
                          )}
                        </div>
                        <h5 className="text-sm font-semibold text-slate-900 mb-1">
                          {step.title}
                        </h5>
                        <p className="text-xs text-slate-500 leading-normal mb-2">
                          <strong className="text-slate-700">Why: </strong>
                          {step.whyItWorks}
                        </p>
                        <p className="text-xs text-slate-600 leading-normal bg-stone-50 p-2 rounded border border-stone-100 font-sans">
                          <strong className="text-slate-800 block mb-0.5">How to apply:</strong>
                          {step.howToApply}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Oxford Challenge Question */}
              <div className="bg-stone-50 border border-stone-200 p-4 rounded-lg mb-6">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-500" /> Academic Challenge
                </p>
                <p className="text-xs text-slate-700 leading-relaxed font-serif">
                  {feedback.challengeQuestion}
                </p>
              </div>

              {/* Action: Proceed to Revision */}
              <div className="mt-auto space-y-3">
                <button
                  id="go-to-revision-btn"
                  onClick={() => setStage("revise")}
                  className="w-full bg-slate-900 text-white font-bold py-3.5 text-xs uppercase tracking-[0.2em] rounded shadow-md hover:bg-slate-800 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  Enter Writing Chamber <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <p className="text-[10px] text-center text-stone-400 font-medium italic">
                  "No good writing is ever lost; it is simply refined by a brave heart."
                </p>
              </div>

            </aside>
          </div>
        )}

        {/* STAGE 3: THE REVISION CHAMBER */}
        {!isLoading && stage === "revise" && feedback && (
          <div id="stage-revise-view" className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            
            {/* Left Column: Reference Guide & Highlight targets */}
            <aside className="w-full lg:w-2/5 bg-stone-100 border-b lg:border-b-0 lg:border-r border-stone-200 p-6 md:p-8 flex flex-col overflow-y-auto shrink-0">
              <div className="space-y-6">
                
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
                    Reference Board
                  </span>
                  <h4 className="text-2xl font-serif italic text-slate-900 font-semibold">
                    The Oxford Guide
                  </h4>
                  <p className="text-xs text-slate-500 leading-normal mt-1">
                    Keep Dr. Sterling's three key steps close in mind as you rewrite. Check them off once you've polished those areas in your text!
                  </p>
                </div>

                {/* STEPS & INTERACTIVE ACTION CHECKLIST */}
                <div className="space-y-3">
                  {feedback.actionableSteps.map((step, idx) => {
                    const isChecked = completedSteps[idx as keyof typeof completedSteps] || false;
                    return (
                      <div
                        key={idx}
                        id={`revision-checklist-${idx}`}
                        className={`bg-white border rounded-lg p-4 transition-all ${
                          isChecked ? "border-emerald-200 bg-emerald-50/10 shadow-sm" : "border-stone-200"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div>
                            <span className={`text-[10px] font-bold uppercase ${isChecked ? "text-emerald-700" : "text-stone-400"}`}>
                              Step {idx + 1} Guide
                            </span>
                            <h5 className={`text-sm font-semibold text-slate-900 ${isChecked ? "line-through text-slate-500" : ""}`}>
                              {step.title}
                            </h5>
                          </div>
                          
                          {/* Checklist button */}
                          <button
                            id={`step-check-btn-${idx}`}
                            onClick={() => {
                              setCompletedSteps(prev => ({
                                ...prev,
                                [idx]: !prev[idx as keyof typeof prev]
                              }));
                            }}
                            className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                              isChecked
                                ? "bg-emerald-600 border-emerald-600 text-white shadow"
                                : "bg-white border-stone-300 hover:border-stone-400 text-transparent"
                            }`}
                            title="Mark as addressed"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-xs text-slate-600 leading-normal mb-2 italic">
                          "{step.howToApply}"
                        </p>

                        <div className="bg-stone-50 border border-stone-150 p-2.5 rounded text-xs font-mono">
                          <p className="text-[10px] font-semibold uppercase text-stone-400 mb-0.5">Original Snippet:</p>
                          <p className="text-slate-700 font-serif italic">"{step.exampleComparison.before}"</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Interactive help tips */}
                <div className="bg-amber-50/60 border border-amber-100 p-4 rounded-lg">
                  <p className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-1">
                    💡 Revision Wisdom
                  </p>
                  <p className="text-xs text-stone-700 leading-relaxed">
                    "Do not fear editing! The most beautiful statues in Oxford are born from blocks of rough marble. Change words, play with sentence structures, and watch your story shine!"
                  </p>
                </div>

              </div>
            </aside>

            {/* Right Column: Active Revision Editor */}
            <main className="flex-1 p-6 md:p-10 flex flex-col overflow-y-auto bg-white">
              <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col">
                
                {/* Revision Header */}
                <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2 shrink-0">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
                      Revision Slate
                    </span>
                    <h3 className="text-2xl font-serif text-slate-900 font-semibold italic">
                      Polishing: {promptTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono text-stone-400">
                    <p>Revision Count: <span className={`font-bold font-sans ${revisionWordCount >= 30 ? "text-emerald-600" : "text-amber-600"}`}>{revisionWordCount} words</span></p>
                  </div>
                </div>

                {/* THE ACTIVE REVISION WRITING PAD */}
                <div className="flex-1 min-h-[300px] border border-stone-200 rounded-lg p-6 md:p-8 relative bg-stone-50/50 shadow-inner flex flex-col">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600 rounded-t-lg"></div>
                  
                  <textarea
                    id="revision-textarea"
                    value={revisionText}
                    onChange={(e) => {
                      setRevisionText(e.target.value);
                      if (error) setError(null);
                    }}
                    className="w-full flex-1 bg-transparent border-none resize-none font-serif text-base md:text-lg leading-relaxed text-slate-700 focus:outline-none focus:ring-0 whitespace-pre-wrap font-story"
                    placeholder="Load your original draft and refine..."
                    title="Write your revised story here"
                  />

                  {/* Submit revision footer */}
                  <div className="border-t border-stone-200/80 pt-4 mt-4 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <p className="text-[11px] text-stone-400 italic">
                      Tip: Ensure you have addressed Dr. Sterling's steps in your rewrite!
                    </p>
                    
                    <div className="flex items-center gap-2">
                      {/* Back to feedback review */}
                      <button
                        id="back-to-feedback-btn"
                        onClick={() => setStage("feedback")}
                        className="px-4 py-2.5 rounded border border-stone-300 hover:border-stone-400 text-slate-700 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Back to Notes
                      </button>

                      {/* Deliver final revision */}
                      <button
                        id="submit-revision-btn"
                        onClick={handleVerifyRevision}
                        disabled={revisionWordCount < 30}
                        className={`px-6 py-2.5 rounded text-xs font-bold uppercase tracking-[0.15em] transition-all flex items-center gap-2 ${
                          revisionWordCount >= 30
                            ? "bg-slate-900 text-white shadow-md hover:bg-slate-800 cursor-pointer"
                            : "bg-stone-200 text-stone-400 cursor-not-allowed"
                        }`}
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Submit Final Revision
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            </main>

          </div>
        )}

        {/* STAGE 4: CELEBRATION, REVIEWS & PRINTABLE CERTIFICATE */}
        {!isLoading && stage === "celebrate" && revisionReview && (
          <div id="stage-celebration-view" className="flex-1 p-6 md:p-12 overflow-y-auto bg-stone-50">
            <div className="max-w-4xl mx-auto space-y-10 pb-16">
              
              {/* Grand Announcement */}
              <div className="text-center space-y-3">
                <div className="inline-block bg-slate-900 text-white rounded-full p-3.5 shadow-md">
                  <Award className="w-8 h-8 text-amber-400 animate-spin" />
                </div>
                <h2 className="text-3xl md:text-4xl font-serif font-semibold italic text-slate-900">
                  Marvelous, Bravo {studentName}!
                </h2>
                <p className="text-slate-500 max-w-xl mx-auto text-sm">
                  Dr. Julian Sterling has finished his review of your revised manuscript. Let us celebrate your hard work, dedication, and creative growth!
                </p>
              </div>

              {/* TWO COLUMN COMPARISON & FEEDBACK REPORT */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Left: General review & Step evaluation */}
                <div className="lg:col-span-7 space-y-6">
                  
                  {/* General review praise card */}
                  <div className="bg-white border border-stone-200 rounded-lg p-6 md:p-8 shadow-sm">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1">
                      <Feather className="w-4 h-4 text-slate-500" /> Dr. Sterling's Tutorial Verdict
                    </h4>
                    <p className="text-sm font-serif italic text-slate-700 leading-relaxed bg-stone-50 p-5 rounded border border-stone-150">
                      "{revisionReview.praiseForRevision}"
                    </p>
                  </div>

                  {/* Step Analysis Breakdown */}
                  <div className="bg-white border border-stone-200 rounded-lg p-6 shadow-sm space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Roadmap Step Progress
                    </h4>
                    
                    <div className="space-y-3">
                      {revisionReview.stepAnalysis.map((analysis, idx) => {
                        return (
                          <div
                            key={idx}
                            id={`final-analysis-card-${idx}`}
                            className={`p-4 rounded-lg border flex items-start gap-3 transition-colors ${
                              analysis.completed
                                ? "bg-emerald-50/15 border-emerald-150"
                                : "bg-amber-50/10 border-amber-150"
                            }`}
                          >
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-white text-xs ${
                              analysis.completed ? "bg-emerald-600" : "bg-amber-500"
                            }`}>
                              {analysis.completed ? <Check className="w-3 h-3" /> : <Hourglass className="w-3 h-3" />}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 mb-0.5">
                                <h5 className="text-xs font-bold uppercase text-slate-400">
                                  Step {idx + 1}
                                </h5>
                                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                                  analysis.completed ? "text-emerald-700 bg-emerald-50" : "text-amber-700 bg-amber-50"
                                }`}>
                                  {analysis.completed ? "Achieved" : "Partial Attempt"}
                                </span>
                              </div>
                              <h6 className="text-sm font-semibold text-slate-900 mb-1">
                                {analysis.title}
                              </h6>
                              <p className="text-xs text-slate-600 leading-relaxed font-sans">
                                {analysis.comment}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Right: Comparative Manuscript */}
                <div className="lg:col-span-5 space-y-6">
                  
                  {/* SIDE BY SIDE STORIES OR REVISION ONLY */}
                  <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
                    <div className="bg-slate-900 px-5 py-3 text-white flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Revised Manuscript</span>
                      <span className="text-[10px] font-mono opacity-80">{revisionWordCount} words</span>
                    </div>
                    
                    <div className="p-6 md:p-8 max-h-[350px] overflow-y-auto bg-stone-50/20 font-story text-base text-slate-700 leading-relaxed font-serif">
                      {revisionText}
                    </div>
                  </div>

                  {/* Side-by-side modal toggle or tip */}
                  <div className="bg-stone-100 border border-stone-200 p-4 rounded-lg">
                    <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                      Academic Note
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Your original draft has been archived. You have completed the full Oxford revision cycle. This is how professional novelists write books!
                    </p>
                  </div>

                </div>

              </div>

              {/* STYLISH PRINTABLE CERTIFICATE CARD */}
              <div 
                id="oxford-certificate" 
                className="bg-white border-8 border-double border-amber-600 p-6 md:p-12 text-center max-w-3xl mx-auto rounded-lg shadow-xl relative overflow-hidden"
              >
                {/* Laurels & Flourish backgrounds */}
                <div className="absolute top-0 left-0 right-0 bottom-0 border-2 border-stone-100 m-2 pointer-events-none"></div>
                
                <div className="space-y-6 relative z-10">
                  
                  {/* Certificate Header */}
                  <div className="space-y-1">
                    <p className="text-amber-800 text-xs font-mono uppercase tracking-[0.25em]">
                      Oxford Junior Writing Academy
                    </p>
                    <h3 className="font-serif text-3xl md:text-4xl text-slate-900 italic font-semibold">
                      Honorary Scholar Certificate
                    </h3>
                  </div>

                  {/* Laurels graphics */}
                  <div className="flex justify-center my-2 text-amber-500 animate-pulse">
                    <span className="text-4xl">❀</span>
                    <span className="text-4xl px-2">🏆</span>
                    <span className="text-4xl">❀</span>
                  </div>

                  {/* Student Name Display */}
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 uppercase tracking-widest">
                      This certificate is proudlly awarded to
                    </p>
                    <h4 className="text-2xl md:text-3xl font-serif text-slate-950 font-bold border-b border-stone-200 pb-2 max-w-md mx-auto italic">
                      {studentName}
                    </h4>
                  </div>

                  {/* Body Text */}
                  <div className="max-w-lg mx-auto space-y-3">
                    <p className="text-xs text-slate-600 leading-relaxed font-sans">
                      For courageously entering the Oxford Writing Chamber, addressing critical editorial steps on <strong className="text-slate-800 font-semibold">"{promptTitle}"</strong>, and mastering the fine art of literary revision.
                    </p>
                    <p className="text-[11px] text-stone-500 font-serif italic">
                      "{revisionReview.finalPraise}"
                    </p>
                  </div>

                  {/* Signatures & Seal */}
                  <div className="pt-6 border-t border-stone-200 flex flex-col md:flex-row items-center justify-around gap-6">
                    
                    {/* Left: Dr Sterling Sign */}
                    <div className="text-center">
                      <p className="font-serif italic text-base text-slate-800 font-semibold mb-0.5">
                        Dr. Julian Sterling
                      </p>
                      <div className="h-0.5 w-32 bg-stone-300 mx-auto"></div>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        Oxford Fellow & Mentor
                      </p>
                    </div>

                    {/* Middle: Custom Wax Seal */}
                    <div className="relative group shrink-0">
                      <div className="w-14 h-14 bg-red-700 rounded-full flex items-center justify-center text-white font-serif text-2xl font-bold shadow-md hover:scale-105 transition-transform cursor-pointer relative z-10 border-4 border-red-800 border-dashed">
                        O
                      </div>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-red-600/30 blur animate-ping pointer-events-none"></div>
                    </div>

                    {/* Right: Date */}
                    <div className="text-center">
                      <p className="font-mono text-xs text-slate-700 mb-0.5">
                        {new Date().toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "long",
                          year: "numeric"
                        })}
                      </p>
                      <div className="h-0.5 w-32 bg-stone-300 mx-auto"></div>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        Date of Accolade
                      </p>
                    </div>

                  </div>

                </div>
              </div>

              {/* Bottom Actions */}
              <div className="text-center pt-4 space-y-4">
                <button
                  id="reset-quest-btn"
                  onClick={handleReset}
                  className="bg-slate-900 text-white font-bold py-3.5 px-8 text-xs uppercase tracking-[0.2em] rounded shadow-md hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Start a New Writing Quest
                </button>
                <p className="text-xs text-stone-500">
                  Ready to hone your quill on a different story prompt?
                </p>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* FOOTER BAR */}
      <footer id="app-footer" className="h-10 bg-white border-t border-stone-200 px-6 flex items-center justify-between text-[10px] text-stone-400 shrink-0 select-none">
        <p className="flex items-center gap-1">
          <span>Made with</span> <Heart className="w-3 h-3 text-red-500" /> <span>for Grade 6 Creative Writers</span>
        </p>
        <p className="font-mono">
          Oxford Academic Styleguide v1.2
        </p>
      </footer>

    </div>
  );
}
