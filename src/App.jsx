import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, Trash2, Edit2, Trophy, 
  Image as ImageIcon, CheckCircle2, Wallet, Bot, Send, X, 
  Search, Home, History, ArrowUpRight, 
  ArrowDownLeft, Coins, Leaf, Sparkles,
  Rocket, Gem, Calendar, Link as LinkIcon,
  LogOut, Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { initializeApp } from "firebase/app";
import { 
  getDatabase, ref, push, set, remove, update, onValue 
} from "firebase/database";
import { 
  getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged 
} from "firebase/auth";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// --- CONFIGURATION ---
// ⚠️ SECURITY NOTE: In a production app, store these keys in a .env file.
const firebaseConfig = {
  apiKey: "AIzaSyCf8b_s19SgsFHjWi5g0_W5paOw2eLoDmU", 
  authDomain: "savvysaver-a7361.firebaseapp.com",
  projectId: "savvysaver-a7361",
  storageBucket: "savvysaver-a7361.firebasestorage.app",
  messagingSenderId: "7530861876",
  appId: "1:7530861876:web:98038df91254e5e883c161",
  measurementId: "G-QK9P3RJMNC",
  databaseURL: "https://savvysaver-a7361-default-rtdb.firebaseio.com/" 
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app); 
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// --- GEMINI API ---
const GEMINI_API_KEY = "AIzaSyDbdZ49skM9ncZjieQAFFz14C_ay4FDoKw"; 
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// --- THEME ---
const THEME = {
  primary: "#36255C",
  secondary: "#D2C3F6",
  bgGradient: "bg-gradient-to-br from-[#F4F1FF] via-[#ECE6FF] to-[#D2C3F6]",
  cardRadius: "rounded-[2.5rem]",
};

const GOLD_THEME = {
    gradient: "bg-gradient-to-br from-[#FFD700] via-[#FDB931] to-[#D4AF37]",
    text: "text-[#4A3B00]",
};

const FontStyles = () => (
  <style>{`
    @import url('https://api.fontshare.com/v2/css?f[]=satoshi@900,700,500,300,400&display=swap');
    body { font-family: 'Satoshi', sans-serif; }
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .glass-panel {
      background: rgba(255, 255, 255, 0.65);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.5);
    }
    .glass-nav {
      background: rgba(255, 255, 255, 0.75);
      backdrop-filter: blur(25px);
      -webkit-backdrop-filter: blur(25px);
      border: 1px solid rgba(255, 255, 255, 0.6);
      box-shadow: 0 15px 35px rgba(54, 37, 92, 0.1);
    }
  `}</style>
);

// --- ANIMATION VARIANTS ---
const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, y: -10 }
};

// --- HELPER COMPONENTS ---

const Toast = ({ message }) => (
  <motion.div 
    initial={{ opacity: 0, y: 50, scale: 0.9 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
    className="fixed bottom-24 md:bottom-10 left-1/2 -translate-x-1/2 z-[100] bg-[#36255C] text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 border border-white/20"
  >
    <div className="bg-[#10B981] rounded-full p-1">
      <CheckCircle2 size={12} className="text-white" />
    </div>
    <span className="font-bold text-sm tracking-wide">{message}</span>
  </motion.div>
);

const DonutChart = ({ goals }) => {
  const total = goals.reduce((acc, g) => acc + Number(g.targetAmount), 0);
  let accumulated = 0;
  
  if (total === 0) return (
    <div className="relative w-32 h-32">
      <svg viewBox="0 0 100 100" className="rotate-[-90deg]">
        <circle cx="50" cy="50" r="40" stroke="#F4F1FF" strokeWidth="12" fill="none" strokeOpacity="0.2" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-white/40 font-bold text-xs">Empty</div>
    </div>
  );

  return (
    <div className="relative w-32 h-32 md:w-40 md:h-40">
      <svg viewBox="0 0 100 100" className="rotate-[-90deg]">
        <circle cx="50" cy="50" r="40" stroke="#000000" strokeWidth="12" fill="none" strokeOpacity="0.1" />
        {goals.map((goal, i) => {
          const percent = (goal.targetAmount / total) * 100;
          const dashArray = `${(percent * 251.2) / 100} 251.2`;
          const offset = 251.2 - ((accumulated * 251.2) / 100);
          accumulated += percent;
          const colors = ['#D2C3F6', '#9F85E8', '#FFFFFF', '#FFD700', '#F472B6'];
          return (
            <circle
              key={goal.id}
              cx="50" cy="50" r="40"
              stroke={colors[i % colors.length]}
              strokeWidth="12"
              fill="none"
              strokeDasharray={dashArray}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">Goals</span>
        <span className="text-2xl font-black">{goals.length}</span>
      </div>
    </div>
  );
};

const HistoryGraph = ({ history }) => {
    // Process data for Recharts
    const data = history.slice(0, 7).reverse().map(h => ({
        date: new Date(h.date).toLocaleDateString(undefined, {day: 'numeric', month: 'short'}),
        amount: h.amount,
        type: h.type
    }));

    if(data.length === 0) return null;

    return (
        <div className="h-64 w-full bg-white rounded-[2.5rem] p-6 shadow-sm mb-6">
            <h3 className="text-sm font-black text-[#36255C] mb-4 uppercase tracking-widest opacity-50">Last 7 Transactions</h3>
            <ResponsiveContainer width="100%" height="85%">
                <BarChart data={data}>
                    <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fontSize: 10, fill: '#36255C', opacity: 0.5, fontWeight: 700}} 
                        dy={10}
                    />
                    <Tooltip 
                        cursor={{fill: '#F4F1FF'}}
                        contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)'}}
                    />
                    <Bar dataKey="amount" radius={[8, 8, 8, 8]} barSize={20}>
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.type === 'deposit' ? '#10B981' : '#EF4444'} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

const CustomProgress = ({ current, target, color }) => {
  const percentage = Math.min(100, Math.max(0, (current / target) * 100));
  return (
    <div className="relative w-full h-4 bg-[#F0EEF6] rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 1.2, ease: "circOut" }}
        className="h-full relative rounded-full"
        style={{ backgroundColor: color || THEME.primary }}
      >
        <div className="absolute inset-0 bg-white/30 w-full animate-[shimmer_2s_infinite] -skew-x-12" />
      </motion.div>
    </div>
  );
};

const Confetti = () => {
    const colors = ['#FFD700', '#D2C3F6', '#36255C', '#10B981', '#FF6B6B'];
    return (
      <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
        {[...Array(30)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ y: -20, x: Math.random() * window.innerWidth, opacity: 1, rotate: 0 }}
            animate={{ y: window.innerHeight + 20, rotate: 360 + Math.random() * 360 }}
            transition={{ 
              duration: 2 + Math.random() * 3, 
              ease: "linear", 
              repeat: Infinity,
              delay: Math.random() * 2
            }}
            style={{
              position: 'absolute',
              width: 8 + Math.random() * 10,
              height: 8 + Math.random() * 10,
              backgroundColor: colors[Math.floor(Math.random() * colors.length)],
              borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            }}
          />
        ))}
      </div>
    );
  };

const GoalCard = ({ goal, onEdit, onDelete }) => {
  const [showActions, setShowActions] = useState(false);
  const percent = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
  const isComplete = percent >= 100;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      onClick={() => setShowActions(!showActions)}
      className={`relative flex flex-col ${THEME.cardRadius} overflow-hidden shadow-xl shadow-[#36255C]/5 transition-all duration-300 bg-white h-full cursor-pointer select-none`}
    >
      <div className="relative h-64 bg-[#F8F6FF] p-6 flex items-center justify-center overflow-hidden">
        {goal.imageUrl ? (
          <img 
            src={goal.imageUrl} 
            alt={goal.title} 
            className="w-full h-full object-contain drop-shadow-2xl z-10 relative"
            onError={(e) => { e.target.src = `https://image.pollinations.ai/prompt/${encodeURIComponent(goal.title)}?width=800&height=600&nologo=true`; }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#D2C3F6]">
            <ImageIcon size={64} className="mb-2" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#36255C]/40">No Preview</span>
          </div>
        )}
        <div className="absolute top-5 left-5 z-20">
          <span className="glass-panel text-[#36255C] text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest shadow-sm">{goal.category}</span>
        </div>
        <AnimatePresence>
          {(showActions) && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#36255C]/40 backdrop-blur-sm z-30 flex items-center justify-center gap-4"
            >
              <button onClick={(e) => { e.stopPropagation(); onEdit(goal); }} className="p-4 bg-white text-[#36255C] rounded-full shadow-lg hover:scale-110 active:scale-95 transition-transform"><Edit2 size={20} /></button>
              <button onClick={(e) => { e.stopPropagation(); onDelete(goal); }} className="p-4 bg-white text-red-500 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-transform"><Trash2 size={20} /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="p-6 flex flex-col flex-1 relative">
        <div className="absolute -top-6 right-6 bg-[#36255C] text-white text-xs font-black px-4 py-3 rounded-2xl shadow-lg border-4 border-white">
            {Math.round(percent)}%
        </div>
        <div className="mb-6">
            <h3 className="text-xl font-bold text-[#36255C] leading-snug line-clamp-2 mb-2">{goal.title}</h3>
            <div className="flex items-center gap-2 text-[#36255C]/50 text-xs font-bold uppercase tracking-wide">
                <span>Target</span>
                <div className="h-px bg-[#36255C]/10 flex-1" />
                <span className="text-[#36255C] text-sm">₹{goal.targetAmount.toLocaleString()}</span>
            </div>
        </div>
        <div className="mt-auto space-y-4">
            <CustomProgress current={goal.currentAmount} target={goal.targetAmount} color={isComplete ? '#10B981' : '#36255C'} />
            <div className="flex justify-between items-center text-xs font-medium">
                 <span className="text-[#36255C]"><span className="font-black text-lg">₹{goal.currentAmount.toLocaleString()}</span> Saved</span>
                 {isComplete ? <span className="flex items-center gap-1 text-emerald-600 font-bold bg-emerald-50 px-3 py-1 rounded-full"><CheckCircle2 size={14}/> Complete</span> : <span className="flex items-center gap-1 text-[#36255C]/40 bg-[#F4F1FF] px-3 py-1 rounded-full">{goal.deadline ? new Date(goal.deadline).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : 'No date'}</span>}
            </div>
        </div>
      </div>
    </motion.div>
  );
};

// --- AI CHATBOT COMPONENT ---
const AIChatbot = ({ isOpen, onClose, onAddGoal }) => {
    const [messages, setMessages] = useState([{ type: 'bot', text: "Hey! I'm your savvy assistant. I can check prices and find deals for you." }]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const chatEndRef = useRef(null);
  
    useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);
  
    async function fetchGeminiSuggestion(query) {
      const systemPrompt = `You are a savvy shopping assistant. TASK: Use Google Search to find the CURRENT market price of "${query}" in India (INR). Return JSON ONLY: { "title": "Product Name", "price": 15000, "category": "General", "image_url": "URL", "product_link": "URL" }`;
      try {
        const response = await fetch(GEMINI_URL, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: systemPrompt }] }], tools: [{ google_search: {} }] })
        });
        const data = await response.json();
        let text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error("No response");
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(text);
        if (!parsed.image_url || parsed.image_url === "null") parsed.image_url = `https://image.pollinations.ai/prompt/${encodeURIComponent(parsed.title)}?width=800&height=600&nologo=true`;
        return parsed;
      } catch (error) { return null; }
    }
  
    const handleSend = async (e) => {
      e.preventDefault();
      if (!input.trim()) return;
      const text = input;
      setInput('');
      setMessages(p => [...p, { type: 'user', text }]);
      setIsTyping(true);
      const data = await fetchGeminiSuggestion(text);
      setIsTyping(false);
      if (data) {
        setMessages(p => [...p, { 
          type: 'bot', text: `Found "${data.title}" for ₹${data.price.toLocaleString()}.`, 
          suggestion: { ...data, id: Date.now(), currentAmount: 0, deadline: "" } 
        }]);
      } else {
        setMessages(p => [...p, { type: 'bot', text: "Couldn't find that. Try something more specific." }]);
      }
    };
  
    return (
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-[#36255C]/10 backdrop-blur-xl" />
              <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative w-full max-w-md h-[80vh] bg-white/80 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/50">
                  <div className="p-6 pb-2 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#36255C] rounded-full flex items-center justify-center text-white shadow-lg"><Sparkles size={18} /></div>
                      <div><h3 className="font-black text-lg text-[#36255C]">Advisor</h3><p className="text-[10px] text-[#36255C]/50 font-bold uppercase tracking-widest">Always Active</p></div>
                    </div>
                    <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/50 hover:bg-white text-[#36255C] transition-colors"><X size={20}/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg, i) => (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={i} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-4 rounded-3xl text-sm font-medium leading-relaxed shadow-sm ${msg.type === 'user' ? 'bg-[#36255C] text-white rounded-br-none' : 'bg-white text-[#36255C] rounded-bl-none border border-white/50'}`}>
                          {msg.text}
                          {msg.suggestion && (
                            <div className="mt-4 bg-[#F8F6FF] rounded-2xl overflow-hidden p-3 border border-[#36255C]/5">
                              <img src={msg.suggestion.image_url} className="w-full h-32 object-contain bg-white rounded-xl mb-3" alt="Product" />
                              <p className="font-bold text-[#36255C] line-clamp-1">{msg.suggestion.title}</p>
                              <p className="text-xl font-black text-[#36255C]">₹{msg.suggestion.price.toLocaleString()}</p>
                              <button onClick={() => { onAddGoal(msg.suggestion); onClose(); }} className="mt-3 w-full py-3 bg-[#36255C] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:scale-105 transition-transform"><Plus size={14}/> Add Goal</button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                    {isTyping && <div className="pl-4 text-xs font-bold text-[#36255C]/40 animate-pulse">Typing...</div>}
                    <div ref={chatEndRef} />
                  </div>
                  <form onSubmit={handleSend} className="p-4 shrink-0">
                    <div className="relative flex items-center gap-2 p-2 bg-white rounded-full shadow-lg border border-white/50">
                      <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about prices..." className="flex-1 pl-6 pr-4 py-3 bg-transparent rounded-full text-sm font-bold text-[#36255C] placeholder-[#36255C]/30 focus:outline-none" />
                      <button disabled={!input.trim()} className="p-3 bg-[#36255C] text-white rounded-full hover:scale-105 transition-transform disabled:opacity-50 shadow-md"><Send size={18}/></button>
                    </div>
                  </form>
              </motion.div>
          </div>
        )}
      </AnimatePresence>
    );
};

// --- LOGIN COMPONENT ---
const LoginScreen = ({ onLogin }) => {
    return (
        <div className={`min-h-screen ${THEME.bgGradient} flex items-center justify-center p-6`}>
            <motion.div 
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                className="bg-white/80 backdrop-blur-xl p-10 rounded-[3rem] shadow-2xl max-w-md w-full text-center border border-white"
            >
                <div className="w-20 h-20 bg-[#36255C] rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg rotate-3 hover:rotate-6 transition-transform">
                    <Sparkles size={40} className="text-[#D2C3F6]" />
                </div>
                <h1 className="text-4xl font-black text-[#36255C] mb-2 tracking-tight">Savvy<span className="text-[#9F85E8]">Saver</span></h1>
                <p className="text-[#36255C]/50 font-medium mb-10">Your dream life, synced everywhere.</p>
                
                <button 
                    onClick={onLogin}
                    className="w-full py-4 bg-white border border-gray-200 rounded-2xl font-bold text-[#36255C] shadow-md hover:scale-105 transition-transform flex items-center justify-center gap-3"
                >
                   <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
                   Sign in with Google
                </button>
            </motion.div>
        </div>
    );
};

// --- MAIN APP ---
export default function App() {
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('home');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showFundModal, setShowFundModal] = useState(false);
  const [fundMode, setFundMode] = useState('deposit');
  const [fundAmount, setFundAmount] = useState('');
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({ title: '', targetAmount: '', currentAmount: '', deadline: '', imageUrl: '', linkUrl: '', category: 'General' });
  const [editingId, setEditingId] = useState(null);

  // AUTH & DATA LISTENER (REALTIME DB)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
            // Subscribe to User's Goals
            const goalsRef = ref(db, `users/${currentUser.uid}/goals`);
            const historyRef = ref(db, `users/${currentUser.uid}/history`);
            
            // Goals Listener
            onValue(goalsRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const loadedGoals = Object.entries(data).map(([key, value]) => ({...value, id: key}));
                    setGoals(loadedGoals);
                } else {
                    setGoals([]);
                }
            });

            // History Listener (Sorted on client side)
            onValue(historyRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const loadedHistory = Object.entries(data).map(([key, value]) => ({...value, id: key}));
                    // Sort by date descending
                    loadedHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
                    setHistory(loadedHistory);
                } else {
                    setHistory([]);
                }
            });
        }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try { await signInWithPopup(auth, googleProvider); } catch(e) { console.error(e); }
  };

  const handleLogout = () => signOut(auth);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const totalSaved = goals.reduce((acc, g) => acc + Number(g.currentAmount), 0);
  const hasUnlockedAwards = goals.length > 0 || totalSaved > 5000;

  // REALTIME DB ACTIONS
  const addTransaction = async (type, amount) => {
      const newHistoryRef = push(ref(db, `users/${user.uid}/history`));
      await set(newHistoryRef, { type, amount, date: new Date().toISOString() });
  };

  const handleTransaction = async (e) => {
    e.preventDefault();
    const amount = Number(fundAmount);
    if (amount <= 0) return;

    if (fundMode === 'deposit') {
      const active = goals.filter(g => g.currentAmount < g.targetAmount);
      if (active.length === 0) { showToast("Create a goal first!"); return; }
      
      const totalNeeded = active.reduce((sum, g) => sum + (g.targetAmount - g.currentAmount), 0);
      
      active.forEach(async (g) => {
          if (g.currentAmount >= g.targetAmount) return;
          const share = Math.floor(((g.targetAmount - g.currentAmount) / totalNeeded) * amount);
          const newAmount = Math.min(g.targetAmount, g.currentAmount + share);
          await update(ref(db, `users/${user.uid}/goals/${g.id}`), { currentAmount: newAmount });
      });
      await addTransaction('deposit', amount);
      showToast(`Deposited ₹${amount}`);
    } else {
      if (amount > totalSaved) { showToast("Insufficient funds!"); return; }
      goals.forEach(async (g) => {
          if(totalSaved === 0) return;
          const ratio = g.currentAmount / totalSaved;
          const newAmount = Math.max(0, g.currentAmount - Math.floor(ratio * amount));
          await update(ref(db, `users/${user.uid}/goals/${g.id}`), { currentAmount: newAmount });
      });
      await addTransaction('withdraw', amount);
      showToast(`Withdrew ₹${amount}`);
    }
    setFundAmount('');
    setShowFundModal(false);
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    const goalData = { ...formData, targetAmount: Number(formData.targetAmount), currentAmount: editingId ? formData.currentAmount : 0 };
    
    if (editingId) {
        await update(ref(db, `users/${user.uid}/goals/${editingId}`), goalData);
        showToast("Goal Updated!");
    } else {
        const newGoalRef = push(ref(db, `users/${user.uid}/goals`));
        await set(newGoalRef, goalData);
        showToast("Dream Created!");
    }
    setShowGoalModal(false);
    setEditingId(null);
    setFormData({ title: '', targetAmount: '', currentAmount: '', deadline: '', imageUrl: '', linkUrl: '', category: 'General' });
  };

  const deleteGoal = async (id) => {
      await remove(ref(db, `users/${user.uid}/goals/${id}`));
      showToast("Goal Deleted");
  };

  const SidebarItem = ({ id, icon: Icon, label }) => (
    <button onClick={() => setActiveTab(id)} className={`group relative w-full flex items-center gap-4 px-6 py-4 rounded-[2rem] transition-all duration-300 ${activeTab === id ? 'bg-[#36255C] text-white shadow-xl shadow-[#36255C]/20' : 'text-[#36255C]/60 hover:bg-white/50'}`}>
      <Icon size={22} className={`transition-transform duration-300 ${activeTab === id ? 'scale-110' : 'group-hover:scale-110'}`} />
      <span className="font-bold text-sm tracking-wide">{label}</span>
    </button>
  );

  // --- RENDER ---
  if (!user) return <LoginScreen onLogin={handleLogin} />;

  return (
    <div className={`min-h-screen ${THEME.bgGradient} text-[#36255C] overflow-hidden selection:bg-[#D2C3F6] selection:text-[#36255C]`}>
      <FontStyles />
      
      {/* SIDEBAR */}
      <div className="hidden md:block fixed left-6 top-6 bottom-6 w-72 glass-panel rounded-[3rem] p-6 z-50 flex flex-col shadow-2xl shadow-[#36255C]/5">
        <div className="flex items-center gap-3 mb-12 px-4 mt-4">
          <div className="w-10 h-10 bg-[#36255C] rounded-xl flex items-center justify-center text-white"><Sparkles size={20} /></div>
          <div><h1 className="font-black text-2xl tracking-tight">Savvy<span className="text-[#9F85E8]">Saver</span></h1></div>
        </div>
        <nav className="space-y-3 flex-1">
          <SidebarItem id="home" icon={Home} label="Dashboard" />
          <SidebarItem id="history" icon={History} label="Transactions" />
          <SidebarItem id="trophies" icon={Trophy} label="Achievements" />
        </nav>
        <div onClick={handleLogout} className="mb-4 px-6 py-4 rounded-[2rem] flex items-center gap-4 text-red-500 hover:bg-red-50 cursor-pointer font-bold text-sm"><LogOut size={22} /> Logout</div>
        <div onClick={() => setIsChatOpen(true)} className="mt-auto glass-nav rounded-[2.5rem] p-6 cursor-pointer hover:scale-105 transition-transform relative overflow-hidden group">
          <Bot size={28} className="text-[#36255C] mb-3" />
          <h4 className="font-bold text-[#36255C] text-lg">AI Advisor</h4>
          <p className="text-[#36255C]/60 text-xs font-medium">Ask for prices & deals</p>
        </div>
      </div>

      <main className="md:pl-80 py-6 min-h-screen pb-24 md:pb-6">
        <div className="md:hidden flex justify-between items-center mb-6 px-4 pt-2">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#36255C] rounded-xl flex items-center justify-center text-white shadow-lg"><Sparkles size={20}/></div>
            <h1 className="font-black text-2xl tracking-tight">SavvySaver</h1>
          </div>
          <button onClick={handleLogout} className="p-2 bg-white rounded-full text-red-500"><LogOut size={20}/></button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div key="home" variants={pageVariants} initial="initial" animate="animate" exit="exit" className="max-w-6xl mx-auto space-y-6 md:space-y-8 px-4 md:px-0">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="col-span-1 lg:col-span-2 relative h-[280px] md:h-[320px] rounded-[3rem] bg-[#36255C] p-8 md:p-10 text-white shadow-2xl shadow-[#36255C]/30 overflow-hidden flex flex-col justify-between group">
                  <div className="absolute top-[-20%] right-[-10%] w-[300px] md:w-[400px] h-[400px] bg-[#5B3F91] rounded-full blur-[80px] opacity-60" />
                  <div className="absolute bottom-[-10%] left-[-10%] w-[200px] md:w-[300px] h-[300px] bg-[#D2C3F6] rounded-full blur-[100px] opacity-20" />
                  <div className="relative z-10 flex justify-between items-center h-full">
                    <div className="flex flex-col justify-between h-full py-2">
                        <div>
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full text-[#D2C3F6] text-xs font-bold uppercase tracking-widest border border-white/5 mb-2 mx-auto md:mx-0">
                                <Wallet size={14} /> Total Vault Value
                            </div>
                            <h2 className="text-5xl md:text-7xl font-black tracking-tighter mt-2">₹{totalSaved.toLocaleString()}</h2>
                        </div>
                        <div className="w-full sm:w-auto flex justify-center md:justify-start">
                            <button onClick={() => { setFundMode('deposit'); setShowFundModal(true); }} className="w-full sm:w-auto px-8 py-4 bg-[#D2C3F6] text-[#36255C] rounded-full font-black text-sm hover:scale-105 transition-transform flex items-center justify-center gap-2 shadow-lg shadow-[#D2C3F6]/20"><Plus size={18} strokeWidth={3} /> Manage Funds</button>
                        </div>
                    </div>
                    <div className="hidden sm:flex items-center justify-center pr-8"><DonutChart goals={goals} /></div>
                  </div>
                </div>
                <div onClick={() => { setEditingId(null); setFormData({ title: '', targetAmount: '', currentAmount: '', deadline: '', imageUrl: '', linkUrl: '', category: 'General' }); setShowGoalModal(true); }} className="hidden lg:flex flex-col items-center justify-center rounded-[3.5rem] bg-[#D2C3F6] cursor-pointer hover:scale-[1.02] transition-transform relative overflow-hidden group shadow-xl">
                   <div className="absolute inset-0 bg-gradient-to-tr from-[#D2C3F6] to-[#E5DEFF] opacity-50" />
                   <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-6 shadow-xl group-hover:rotate-90 transition-transform duration-500"><Plus size={32} className="text-[#36255C]" /></div>
                   <h3 className="font-black text-2xl text-[#36255C]">New Dream</h3>
                   <p className="text-[#36255C]/70 font-bold mt-1">Start saving today</p>
                </div>
              </div>
              <div className="pb-10 md:pb-32">
                <div className="flex items-center justify-between mb-6 md:mb-8">
                   <div><h3 className="text-2xl md:text-3xl font-black text-[#36255C]">Active Goals</h3><p className="text-[#36255C]/60 font-medium mt-1 text-sm md:text-base">Keep the momentum going</p></div>
                   <button onClick={() => { setEditingId(null); setFormData({ title: '', targetAmount: '', currentAmount: '', deadline: '', imageUrl: '', linkUrl: '', category: 'General' }); setShowGoalModal(true); }} className="lg:hidden p-4 bg-[#36255C] text-white rounded-full shadow-lg active:scale-95 transition-transform"><Plus size={24}/></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">
                   {goals.map(g => ( <GoalCard key={g.id} goal={g} onEdit={(goal) => { setEditingId(goal.id); setFormData(goal); setShowGoalModal(true); }} onDelete={(goal) => deleteGoal(goal.id)} /> ))}
                   {goals.length === 0 && ( <div className="col-span-full py-24 text-center rounded-[3rem] border-4 border-dashed border-[#36255C]/10"><Leaf className="w-16 h-16 text-[#D2C3F6] mx-auto mb-4" /><p className="text-[#36255C]/40 font-bold text-lg">Your vault is empty.</p></div> )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div key="history" variants={pageVariants} initial="initial" animate="animate" exit="exit" className="max-w-4xl mx-auto glass-panel rounded-[3rem] p-8 shadow-xl mx-4 md:mx-auto">
               <h2 className="text-3xl font-black mb-8 px-2">Transaction History</h2>
               <HistoryGraph history={history} />
               <div className="space-y-4 px-2">
                  {history.map((h) => (
                     <div key={h.id} className="flex items-center justify-between p-6 bg-white rounded-[2rem] shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4">
                           <div className={`p-4 rounded-full ${h.type === 'deposit' ? 'bg-[#D2C3F6] text-[#36255C]' : 'bg-[#FFE4E4] text-red-500'}`}>{h.type === 'deposit' ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}</div>
                           <div><p className="font-bold text-base md:text-lg text-[#36255C]">{h.type === 'deposit' ? 'Added Funds' : 'Withdrawn'}</p><p className="text-[#36255C]/50 text-xs md:text-sm font-bold">{new Date(h.date).toLocaleDateString()}</p></div>
                        </div>
                        <span className={`font-black text-lg md:text-xl ${h.type === 'deposit' ? 'text-[#36255C]' : 'text-slate-400'}`}>{h.type === 'deposit' ? '+' : '-'} ₹{h.amount.toLocaleString()}</span>
                     </div>
                  ))}
                  {history.length === 0 && <p className="text-center py-10 opacity-50 font-bold">No transactions recorded.</p>}
               </div>
            </motion.div>
          )}
          
          {activeTab === 'trophies' && (
             <motion.div key="trophies" variants={pageVariants} initial="initial" animate="animate" exit="exit" className="max-w-5xl mx-auto px-4 md:px-0">
                {hasUnlockedAwards && <Confetti />}
                <h2 className="text-3xl font-black mb-8 px-2 text-[#36255C]">Hall of Fame</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                   {[{ l: 'Dreamer', d: 'Created 1st goal', u: goals.length > 0, icon: Rocket }, { l: 'Saver', d: 'Saved ₹5k+', u: totalSaved > 5000, icon: Wallet }, { l: 'High Roller', d: 'Saved ₹50k+', u: totalSaved > 50000, icon: Gem }, { l: 'Champion', d: 'Goal Met', u: goals.some(g => g.currentAmount >= g.targetAmount), icon: Trophy }].map((badge, i) => (
                      <div key={i} className={`aspect-square rounded-[2.5rem] flex flex-col items-center justify-center text-center p-4 transition-all relative overflow-hidden ${badge.u ? `shadow-xl scale-100 ${GOLD_THEME.gradient}` : 'bg-white/50 opacity-50 grayscale scale-95'}`}>
                          {badge.u && <div className="absolute inset-0 bg-white/20 animate-pulse pointer-events-none" />}
                          <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 relative z-10 ${badge.u ? 'bg-white text-[#DAA520] shadow-md' : 'bg-gray-200'}`}><badge.icon size={28} fill={badge.u ? "#DAA520" : "none"} /></div>
                          <h4 className={`font-black text-lg leading-tight relative z-10 ${badge.u ? GOLD_THEME.text : 'text-[#36255C]'}`}>{badge.l}</h4>
                          <p className={`text-xs font-bold mt-1 relative z-10 ${badge.u ? 'text-[#4A3B00]/60' : 'opacity-60'}`}>{badge.d}</p>
                      </div>
                   ))}
                </div>
             </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AIChatbot isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} onAddGoal={(aiGoal) => { 
          const newGoal = { title: aiGoal.title, targetAmount: Number(aiGoal.price), currentAmount: 0, deadline: new Date(Date.now() + 7776000000).toISOString().split('T')[0], imageUrl: aiGoal.image_url, linkUrl: aiGoal.product_link || '', category: aiGoal.category || 'General' };
          const newGoalRef = push(ref(db, `users/${user.uid}/goals`));
          set(newGoalRef, newGoal);
          showToast(`Added ${aiGoal.title}!`);
      }} />

      {!isChatOpen && (
        <div className="md:hidden fixed bottom-6 inset-x-6 glass-nav p-3 pb-3 z-50 rounded-[2.5rem] flex justify-between items-center px-6 transition-all duration-300">
            <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center justify-center gap-1 ${activeTab === 'home' ? 'text-[#36255C]' : 'text-[#36255C]/40'}`}><Home size={22} strokeWidth={activeTab === 'home' ? 3 : 2.5} /><span className="text-[9px] font-bold">Home</span></button>
            <button onClick={() => setIsChatOpen(true)} className="flex flex-col items-center justify-center gap-1 text-[#36255C]/40 hover:text-[#36255C] transition-colors"><Bot size={22} strokeWidth={2.5} /><span className="text-[9px] font-bold">Advisor</span></button>
            <button onClick={() => setActiveTab('trophies')} className={`flex flex-col items-center justify-center gap-1 ${activeTab === 'trophies' ? 'text-[#36255C]' : 'text-[#36255C]/40'}`}><Trophy size={22} strokeWidth={activeTab === 'trophies' ? 3 : 2.5} /><span className="text-[9px] font-bold">Awards</span></button>
            <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center justify-center gap-1 ${activeTab === 'history' ? 'text-[#36255C]' : 'text-[#36255C]/40'}`}><History size={22} strokeWidth={activeTab === 'history' ? 3 : 2.5} /><span className="text-[9px] font-bold">History</span></button>
        </div>
      )}

      {toast && <Toast message={toast} />}

      <AnimatePresence>
        {showGoalModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#36255C]/60 backdrop-blur-md">
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowGoalModal(false)} className="absolute inset-0" />
             <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-[#F8F6FF] w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden relative z-10 max-h-[90vh] overflow-y-auto">
                <div className="p-8 pb-0 flex justify-between items-center"><h3 className="font-black text-2xl text-[#36255C]">{editingId ? 'Edit Dream' : 'New Dream'}</h3><button onClick={() => setShowGoalModal(false)} className="w-10 h-10 flex items-center justify-center bg-white rounded-full hover:bg-gray-100 shadow-sm"><X size={20}/></button></div>
                <form onSubmit={handleGoalSubmit} className="p-8 space-y-6">
                   <div className="relative h-48 bg-white rounded-[2.5rem] border-2 border-dashed border-[#D2C3F6] flex flex-col items-center justify-center overflow-hidden group hover:border-[#36255C] transition-colors">
                      {formData.imageUrl ? <img src={formData.imageUrl} className="w-full h-full object-cover" alt="Preview"/> : (<div className="text-center text-[#36255C]/40"><div className="w-12 h-12 bg-[#F4F1FF] rounded-full flex items-center justify-center mx-auto mb-2"><ImageIcon className="opacity-50" size={20}/></div><span className="text-[10px] font-black uppercase tracking-widest">No Image</span></div>)}
                      <button type="button" onClick={() => window.open(`https://www.google.com/search?tbm=isch&q=${formData.title || 'luxury'}`, '_blank')} className="absolute bottom-4 right-4 bg-[#36255C] text-white px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"><Search size={14}/> Find</button>
                   </div>
                   <div className="space-y-6">
                      <div><label className="block pl-5 mb-2 text-[10px] font-black uppercase tracking-widest text-[#36255C]/50">Title</label><input required type="text" className="w-full px-6 py-5 bg-white rounded-[2rem] font-bold text-[#36255C] placeholder:text-[#36255C]/20 shadow-sm border border-transparent focus:border-[#D2C3F6] focus:ring-4 focus:ring-[#D2C3F6]/20 transition-all outline-none" placeholder="e.g. Europe Trip" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} /></div>
                      <div className="grid grid-cols-2 gap-4">
                         <div><label className="block pl-5 mb-2 text-[10px] font-black uppercase tracking-widest text-[#36255C]/50">Target</label><div className="relative"><span className="absolute left-6 top-1/2 -translate-y-1/2 text-[#36255C]/40 font-bold">₹</span><input required type="number" className="w-full pl-10 pr-6 py-5 bg-white rounded-[2rem] font-bold text-[#36255C] shadow-sm border border-transparent focus:border-[#D2C3F6] focus:ring-4 focus:ring-[#D2C3F6]/20 transition-all outline-none" value={formData.targetAmount} onChange={e => setFormData({...formData, targetAmount: e.target.value})} /></div></div>
                         <div><label className="block pl-5 mb-2 text-[10px] font-black uppercase tracking-widest text-[#36255C]/50">Category</label><select className="w-full px-6 py-5 bg-white rounded-[2rem] font-bold text-[#36255C] shadow-sm border border-transparent focus:border-[#D2C3F6] focus:ring-4 focus:ring-[#D2C3F6]/20 transition-all outline-none appearance-none" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>{['General', 'Tech', 'Travel', 'Vehicle', 'Home'].map(c => <option key={c}>{c}</option>)}</select></div>
                      </div>
                      <div><label className="block pl-5 mb-2 text-[10px] font-black uppercase tracking-widest text-[#36255C]/50">Image URL</label><input type="url" className="w-full px-6 py-5 bg-white rounded-[2rem] font-bold text-[#36255C] text-sm placeholder:text-[#36255C]/20 shadow-sm border border-transparent focus:border-[#D2C3F6] focus:ring-4 focus:ring-[#D2C3F6]/20 transition-all outline-none" placeholder="https://..." value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} /></div>
                      <div className="grid grid-cols-2 gap-4">
                          <div><label className="block pl-5 mb-2 text-[10px] font-black uppercase tracking-widest text-[#36255C]/50">Deadline</label><div className="relative"><Calendar size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-[#36255C]/30"/><input type="date" className="w-full pl-12 pr-4 py-5 bg-white rounded-[2rem] font-bold text-[#36255C] text-sm shadow-sm border border-transparent focus:border-[#D2C3F6] focus:ring-4 focus:ring-[#D2C3F6]/20 transition-all outline-none" value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} /></div></div>
                          <div><label className="block pl-5 mb-2 text-[10px] font-black uppercase tracking-widest text-[#36255C]/50">Link</label><div className="relative"><LinkIcon size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-[#36255C]/30"/><input type="url" className="w-full pl-12 pr-4 py-5 bg-white rounded-[2rem] font-bold text-[#36255C] text-sm placeholder:text-[#36255C]/20 shadow-sm border border-transparent focus:border-[#D2C3F6] focus:ring-4 focus:ring-[#D2C3F6]/20 transition-all outline-none" placeholder="Shop Link" value={formData.linkUrl} onChange={e => setFormData({...formData, linkUrl: e.target.value})} /></div></div>
                      </div>
                   </div>
                   <button type="submit" className="w-full py-5 bg-[#36255C] text-white rounded-[2rem] font-black text-lg shadow-xl shadow-[#36255C]/20 hover:scale-[1.02] active:scale-95 transition-all">{editingId ? 'Save Changes' : 'Create Goal'}</button>
                </form>
             </motion.div>
          </div>
        )}
        {showFundModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#36255C]/60 backdrop-blur-md">
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowFundModal(false)} className="absolute inset-0" />
             <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl p-8 relative z-10 text-center">
                <button onClick={() => setShowFundModal(false)} className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full hover:bg-gray-200"><X size={20}/></button>
                <div className={`w-20 h-20 rounded-[2rem] mx-auto mb-6 flex items-center justify-center transition-colors ${fundMode === 'deposit' ? 'bg-[#D2C3F6] text-[#36255C]' : 'bg-[#FFE4E4] text-red-500'}`}><Coins size={40} /></div>
                <h3 className="text-2xl font-black text-[#36255C] mb-6">Manage Funds</h3>
                <div className="flex bg-[#F4F1FF] p-2 rounded-[2rem] mb-8">
                   <button onClick={() => setFundMode('deposit')} className={`flex-1 py-3 rounded-[1.5rem] text-sm font-bold transition-all ${fundMode === 'deposit' ? 'bg-white text-[#36255C] shadow-md' : 'text-[#36255C]/40'}`}>Deposit</button>
                   <button onClick={() => setFundMode('withdraw')} className={`flex-1 py-3 rounded-[1.5rem] text-sm font-bold transition-all ${fundMode === 'withdraw' ? 'bg-white text-red-500 shadow-md' : 'text-[#36255C]/40'}`}>Withdraw</button>
                </div>
                <form onSubmit={handleTransaction}>
                   <div className="relative mb-8">
                      <span className="absolute left-8 top-1/2 -translate-y-1/2 text-3xl font-bold text-[#36255C]/20">₹</span>
                      <input autoFocus type="number" placeholder="0" className="w-full pl-12 pr-6 py-6 bg-[#F4F1FF] rounded-[2.5rem] text-4xl font-black text-[#36255C] text-center focus:outline-none focus:ring-4 focus:ring-[#D2C3F6]" value={fundAmount} onChange={e => setFundAmount(e.target.value)} />
                   </div>
                   <button type="submit" className={`w-full py-5 text-white rounded-[2.5rem] font-black text-lg shadow-xl hover:scale-[1.02] transition-transform ${fundMode === 'deposit' ? 'bg-[#36255C]' : 'bg-red-500'}`}>{fundMode === 'deposit' ? 'Add Funds' : 'Withdraw'}</button>
                </form>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}