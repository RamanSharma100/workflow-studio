import { useState, useEffect, useRef } from 'react';
import { FaRobot } from 'react-icons/fa';
import {
  Header,
  HeroSection,
  PromptSynthesisBox,
  WorkflowDemoCanvas,
  HowItWorksSection,
  UseCasesSection,
  LiveScreenSection,
  BenefitsSection,
  CallToActionSection,
  INITIAL_SCENARIOS,
  type Scenario,
  type NodeSim,
} from '@/components/home';

const HomePage = () => {
  const [scenarios, setScenarios] = useState<Scenario[]>(INITIAL_SCENARIOS);
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(2);
  const [isSimulating, setIsSimulating] = useState(true);
  const [generationStep, setGenerationStep] = useState<'idle' | 'analyzing' | 'building' | 'done'>('idle');
  const [generationMessage, setGenerationMessage] = useState('');
  const canvasRef = useRef<HTMLDivElement>(null);

  const activeScenario = scenarios[activePresetIndex] || scenarios[0];

  // Simulation step progression
  useEffect(() => {
    if (!isSimulating) return;
    const interval = setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % activeScenario.nodes.length);
    }, 2600);

    return () => clearInterval(interval);
  }, [isSimulating, activeScenario]);

  // Intelligent Prompt Synthesis Engine
  const handleSynthesizeWorkflow = (promptText: string) => {
    if (!promptText.trim()) return;

    setGenerationStep('analyzing');
    setGenerationMessage(`🧠 Understanding your request: "${promptText.slice(0, 35)}..."`);

    setTimeout(() => {
      setGenerationStep('building');
      setGenerationMessage('✨ Building visual automation steps for your computer...');

      setTimeout(() => {
        const textLower = promptText.toLowerCase();

        const dynamicNodes: NodeSim[] = [
          {
            id: 'node-1',
            title: textLower.includes('every') || textLower.includes('morning') || textLower.includes('daily') ? 'Daily Schedule' : 'Start Automation',
            domain: 'terminal',
            action: 'Trigger: One-click start or schedule',
            status: 'completed',
          },
        ];

        if (textLower.includes('amazon') || textLower.includes('price') || textLower.includes('website') || textLower.includes('portal') || textLower.includes('download') || textLower.includes('shop')) {
          dynamicNodes.push({
            id: 'node-2',
            title: textLower.includes('amazon') ? 'Open Amazon Page' : 'Open Website',
            domain: 'web',
            action: 'Browser: Go to target web page',
            status: 'completed',
          });
          dynamicNodes.push({
            id: 'node-3',
            title: textLower.includes('price') ? 'Read Item Price' : 'Collect Information',
            domain: 'web',
            action: 'Extract: Read info from page',
            status: 'running',
            output: 'Found info (Updated just now)',
          });
        } else {
          dynamicNodes.push({
            id: 'node-2',
            title: 'Open Applications',
            domain: 'os',
            action: 'Computer: Start target app',
            status: 'completed',
          });
          dynamicNodes.push({
            id: 'node-3',
            title: 'Perform Work Steps',
            domain: 'os',
            action: 'Keyboard: Type text & click',
            status: 'running',
            output: 'Completed (0 mistakes)',
          });
        }

        if (textLower.includes('if') || textLower.includes('below') || textLower.includes('check') || textLower.includes('drop')) {
          dynamicNodes.push({
            id: 'node-4',
            title: 'Smart Condition Check',
            domain: 'logic',
            action: 'Smart Check: Is target met?',
            status: 'idle',
          });
        } else {
          dynamicNodes.push({
            id: 'node-4',
            title: 'AI Smart Summary',
            domain: 'ai',
            action: 'AI Assistant: Summarize findings',
            status: 'idle',
          });
        }

        if (textLower.includes('chat') || textLower.includes('alert') || textLower.includes('message')) {
          dynamicNodes.push({
            id: 'node-5',
            title: 'Send Chat Notification',
            domain: 'terminal',
            action: 'Notify: Send instant alert',
            status: 'idle',
          });
        } else if (textLower.includes('excel') || textLower.includes('spreadsheet')) {
          dynamicNodes.push({
            id: 'node-5',
            title: 'Add to Excel Sheet',
            domain: 'os',
            action: 'Excel: Save entry into spreadsheet',
            status: 'idle',
          });
        } else {
          dynamicNodes.push({
            id: 'node-5',
            title: 'Save Proof & Finish',
            domain: 'os',
            action: 'Screen: Save screenshot proof',
            status: 'idle',
          });
        }

        const newScenario: Scenario = {
          id: `custom-${Date.now()}`,
          name: `Custom Flow: ${promptText.slice(0, 26)}...`,
          icon: <FaRobot className="text-violet-400" />,
          badge: `✨ AI Created (${dynamicNodes.length} Steps)`,
          prompt: promptText,
          nodes: dynamicNodes,
          isCustom: true,
        };

        setScenarios([newScenario, ...INITIAL_SCENARIOS]);
        setActivePresetIndex(0);
        setActiveStepIndex(1);
        setGenerationStep('done');
        setGenerationMessage('🎉 Created your custom visual automation!');

        setTimeout(() => {
          canvasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 150);

        setTimeout(() => {
          setGenerationStep('idle');
        }, 4000);
      }, 800);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-gray-100 font-sans selection:bg-violet-500/30 selection:text-violet-200 overflow-x-hidden">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[320px] sm:w-[700px] md:w-[1000px] h-[450px] sm:h-[550px] bg-gradient-to-b from-violet-600/15 via-indigo-600/8 to-transparent rounded-full blur-[100px] sm:blur-[140px]" />
        <div className="absolute top-[35%] -right-20 sm:-right-40 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] bg-cyan-500/8 rounded-full blur-[120px] sm:blur-[160px]" />
        <div className="absolute top-[65%] -left-20 sm:-left-40 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] bg-fuchsia-600/8 rounded-full blur-[120px] sm:blur-[160px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] sm:[background-size:28px_28px] opacity-60" />
      </div>

      {/* Navigation Header */}
      <Header />

      {/* Hero Section */}
      <HeroSection />

      {/* AI Prompt Bar */}
      <PromptSynthesisBox
        onSynthesize={handleSynthesizeWorkflow}
        generationStep={generationStep}
        generationMessage={generationMessage}
      />

      {/* Interactive Workflow Canvas Simulation */}
      <WorkflowDemoCanvas
        canvasRef={canvasRef}
        scenarios={scenarios}
        activeScenario={activeScenario}
        activePresetIndex={activePresetIndex}
        activeStepIndex={activeStepIndex}
        isSimulating={isSimulating}
        onSelectPreset={(idx) => {
          setActivePresetIndex(idx);
          setActiveStepIndex(1);
        }}
        onToggleSimulating={() => setIsSimulating(!isSimulating)}
      />

      {/* How It Works in 3 Steps */}
      <HowItWorksSection />

      {/* What Is This For? (Use Cases) */}
      <UseCasesSection />

      {/* Live Remote Screen Showcase */}
      <LiveScreenSection />

      {/* Why Choose Us */}
      <BenefitsSection />

      {/* Call to Action & Footer */}
      <CallToActionSection />
    </div>
  );
};

export default HomePage;
