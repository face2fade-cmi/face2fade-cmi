
Action: file_editor view /app/frontend/src/App.js
Observation: [Showing lines 1-950 of 950 total] /app/frontend/src/App.js:
1|import React, { useState, useEffect, useRef, useCallback } from "react";
2|import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
3|import axios from "axios";
4|import { Toaster, toast } from "sonner";
5|import { Upload, User, LogOut, History, Sparkles, ArrowRight, ChevronDown, Camera, Loader2 } from "lucide-react";
6|import { Button } from "./components/ui/button";
7|import { Card, CardContent } from "./components/ui/card";
8|import { Progress } from "./components/ui/progress";
9|import {
10|  DropdownMenu,
11|  DropdownMenuContent,
12|  DropdownMenuItem,
13|  DropdownMenuTrigger,
14|} from "./components/ui/dropdown-menu";
15|
16|const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
17|const API = `${BACKEND_URL}/api`;
18|
19|// ============ Auth Context ============
20|const AuthContext = React.createContext(null);
21|
22|const useAuth = () => {
23|  const context = React.useContext(AuthContext);
24|  if (!context) throw new Error("useAuth must be used within AuthProvider");
25|  return context;
26|};
27|
28|const AuthProvider = ({ children }) => {
29|  const [user, setUser] = useState(null);
30|  const [loading, setLoading] = useState(true);
31|  const [trialStatus, setTrialStatus] = useState({ remaining_trials: 3, limit: 3 });
32|
33|  const checkAuth = useCallback(async () => {
34|    // CRITICAL: If returning from OAuth callback, skip the /me check.
35|    // AuthCallback will exchange the session_id and establish the session first.
36|    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
37|    if (window.location.hash?.includes('session_id=')) {
38|      setLoading(false);
39|      return;
40|    }
41|
42|    try {
43|      const response = await axios.get(`${API}/auth/me`, { withCredentials: true });
44|      setUser(response.data);
45|    } catch (error) {
46|      setUser(null);
47|    } finally {
48|      setLoading(false);
49|    }
50|  }, []);
51|
52|  const fetchTrialStatus = useCallback(async () => {
53|    try {
54|      const response = await axios.get(`${API}/trials/status`);
55|      setTrialStatus(response.data);
56|    } catch (error) {
57|      console.error("Failed to fetch trial status");
58|    }
59|  }, []);
60|
61|  useEffect(() => {
62|    checkAuth();
63|    fetchTrialStatus();
64|  }, [checkAuth, fetchTrialStatus]);
65|
66|  const login = () => {
67|    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
68|    const redirectUrl = window.location.origin + '/dashboard';
69|    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
70|  };
71|
72|  const logout = async () => {
73|    try {
74|      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
75|      setUser(null);
76|      toast.success("Déconnexion réussie");
77|    } catch (error) {
78|      console.error("Logout error:", error);
79|    }
80|  };
81|
82|  return (
83|    <AuthContext.Provider value={{ user, setUser, loading, login, logout, trialStatus, fetchTrialStatus, checkAuth }}>
84|      {children}
85|    </AuthContext.Provider>
86|  );
87|};
88|
89|// ============ Auth Callback ============
90|const AuthCallback = () => {
91|  const navigate = useNavigate();
92|  const { setUser, checkAuth } = useAuth();
93|  const hasProcessed = useRef(false);
94|
95|  useEffect(() => {
96|    if (hasProcessed.current) return;
97|    hasProcessed.current = true;
98|
99|    const processAuth = async () => {
100|      const hash = window.location.hash;
101|      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
102|      
103|      if (sessionIdMatch) {
104|        const sessionId = sessionIdMatch[1];
105|        try {
106|          const response = await axios.post(`${API}/auth/session`, { session_id: sessionId }, { withCredentials: true });
107|          setUser(response.data);
108|          toast.success(`Bienvenue, ${response.data.name}!`);
109|          navigate('/dashboard', { replace: true, state: { user: response.data } });
110|        } catch (error) {
111|          console.error("Auth error:", error);
112|          toast.error("Erreur d'authentification");
113|          navigate('/', { replace: true });
114|        }
115|      } else {
116|        navigate('/', { replace: true });
117|      }
118|    };
119|
120|    processAuth();
121|  }, [navigate, setUser, checkAuth]);
122|
123|  return (
124|    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
125|      <div className="text-center">
126|        <Loader2 className="w-12 h-12 animate-spin text-[#C07C66] mx-auto mb-4" />
127|        <p className="font-sans text-stone-600">Connexion en cours...</p>
128|      </div>
129|    </div>
130|  );
131|};
132|
133|// ============ Header ============
134|const Header = () => {
135|  const { user, login, logout } = useAuth();
136|  const navigate = useNavigate();
137|
138|  return (
139|    <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/20 shadow-sm" data-testid="header">
140|      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
141|        <button 
142|          onClick={() => navigate('/')} 
143|          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
144|          data-testid="logo-button"
145|        >
146|          <Sparkles className="w-6 h-6 text-[#C07C66]" strokeWidth={1.5} />
147|          <span className="font-serif text-2xl font-medium text-stone-900 tracking-tight">L'Atelier IA</span>
148|        </button>
149|
150|        <nav className="flex items-center gap-4">
151|          {user ? (
152|            <DropdownMenu>
153|              <DropdownMenuTrigger asChild>
154|                <Button variant="ghost" className="flex items-center gap-2" data-testid="user-menu-button">
155|                  {user.picture ? (
156|                    <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full" />
157|                  ) : (
158|                    <User className="w-5 h-5" strokeWidth={1.5} />
159|                  )}
160|                  <span className="hidden sm:inline font-sans text-sm">{user.name}</span>
161|                  <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
162|                </Button>
163|              </DropdownMenuTrigger>
164|              <DropdownMenuContent align="end" className="w-48">
165|                <DropdownMenuItem onClick={() => navigate('/history')} data-testid="history-menu-item">
166|                  <History className="w-4 h-4 mr-2" strokeWidth={1.5} />
167|                  Historique
168|                </DropdownMenuItem>
169|                <DropdownMenuItem onClick={logout} data-testid="logout-menu-item">
170|                  <LogOut className="w-4 h-4 mr-2" strokeWidth={1.5} />
171|                  Déconnexion
172|                </DropdownMenuItem>
173|              </DropdownMenuContent>
174|            </DropdownMenu>
175|          ) : (
176|            <Button 
177|              onClick={login}
178|              className="bg-[#C07C66] hover:bg-[#A66854] text-white rounded-full px-6"
179|              data-testid="login-button"
180|            >
181|              Se connecter
182|            </Button>
183|          )}
184|        </nav>
185|      </div>
186|    </header>
187|  );
188|};
189|
190|// ============ Landing Page ============
191|const LandingPage = () => {
192|  const { user, login, trialStatus } = useAuth();
193|  const navigate = useNavigate();
194|
195|  const handleStart = () => {
196|    navigate('/upload');
197|  };
198|
199|  return (
200|    <div className="min-h-screen bg-[#FAF9F6]">
201|      {/* Hero Section */}
202|      <section className="relative min-h-screen flex items-center" data-testid="hero-section">
203|        {/* Background Image */}
204|        <div className="absolute inset-0 z-0">
205|          <img 
206|            src="https://static.prod-images.emergentagent.com/jobs/37dc1054-6309-4b63-b6f0-003555ddff4f/images/a59fa98dda797c13b43246d01a32bae835f1b5c1bee63a518b0658b451a3453d.png"
207|            alt="Background"
208|            className="w-full h-full object-cover"
209|          />
210|          <div className="absolute inset-0 bg-gradient-to-r from-[#FAF9F6]/95 via-[#FAF9F6]/80 to-[#FAF9F6]/60" />
211|        </div>
212|
213|        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-20">
214|          <div className="max-w-2xl">
215|            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-stone-900 leading-tight animate-fade-in-up" data-testid="hero-title">
216|              Votre nouvelle coupe de cheveux vous attend
217|            </h1>
218|            <p className="mt-6 text-lg sm:text-xl font-sans leading-relaxed text-stone-600 animate-fade-in-up stagger-1" data-testid="hero-subtitle">
219|              Notre intelligence artificielle analyse la forme de votre visage et la texture de vos cheveux pour vous recommander la coupe parfaite.
220|            </p>
221|
222|            <div className="mt-10 flex flex-col sm:flex-row gap-4 animate-fade-in-up stagger-2">
223|              <Button 
224|                onClick={handleStart}
225|                className="bg-[#C07C66] hover:bg-[#A66854] text-white rounded-full px-8 py-6 text-lg font-sans flex items-center gap-2"
226|                data-testid="cta-upload-button"
227|              >
228|                <Camera className="w-5 h-5" strokeWidth={1.5} />
229|                Commencer l'analyse
230|                <ArrowRight className="w-5 h-5" strokeWidth={1.5} />
231|              </Button>
232|              
233|              {!user && (
234|                <Button 
235|                  variant="outline"
236|                  onClick={login}
237|                  className="border-stone-300 text-stone-700 hover:bg-stone-50 rounded-full px-8 py-6 text-lg font-sans"
238|                  data-testid="google-auth-button"
239|                >
240|                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
241|                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
242|                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
243|                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
244|                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
245|                  </svg>
246|                  Se connecter avec Google
247|                </Button>
248|              )}
249|            </div>
250|
251|            {!user && (
252|              <p className="mt-6 text-sm text-stone-500 font-sans animate-fade-in-up stagger-3" data-testid="trial-info">
253|                <span className="font-medium">{trialStatus.remaining_trials} essais gratuits</span> restants sans compte
254|              </p>
255|            )}
256|          </div>
257|        </div>
258|      </section>
259|
260|      {/* Features Section */}
261|      <section className="py-20 px-6 bg-white" data-testid="features-section">
262|        <div className="max-w-7xl mx-auto">
263|          <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-center text-stone-900 mb-16">
264|            Comment ça fonctionne
265|          </h2>
266|
267|          <div className="grid md:grid-cols-3 gap-8">
268|            {[
269|              { icon: Camera, title: "Téléchargez votre photo", desc: "Prenez ou téléchargez une photo de votre visage bien éclairée" },
270|              { icon: Sparkles, title: "Analyse IA", desc: "Notre IA analyse la forme de votre visage et la texture de vos cheveux" },
271|              { icon: User, title: "Recommandations", desc: "Découvrez les coupes qui vous iront le mieux avec des visualisations générées" }
272|            ].map((feature, i) => (
273|              <Card key={i} className="bg-stone-50 border-stone-200 card-hover" data-testid={`feature-card-${i}`}>
274|                <CardContent className="p-8 text-center">
275|                  <div className="w-16 h-16 rounded-full bg-[#C07C66]/10 flex items-center justify-center mx-auto mb-6">
276|                    <feature.icon className="w-8 h-8 text-[#C07C66]" strokeWidth={1.5} />
277|                  </div>
278|                  <h3 className="font-serif text-xl font-medium text-stone-900 mb-3">{feature.title}</h3>
279|                  <p className="font-sans text-stone-600 leading-relaxed">{feature.desc}</p>
280|                </CardContent>
281|              </Card>
282|            ))}
283|          </div>
284|        </div>
285|      </section>
286|
287|      {/* Testimonial/Showcase Section */}
288|      <section className="py-20 px-6 bg-[#FAF9F6]" data-testid="showcase-section">
289|        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
290|          <div>
291|            <img 
292|              src="https://images.unsplash.com/photo-1774379456707-0707b509cce6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwyfHxlbGVnYW50JTIwcG9ydHJhaXQlMjBjdXJseSUyMGhhaXJ8ZW58MHx8fHwxNzc2MDY3OTcwfDA&ixlib=rb-4.1.0&q=85"
293|              alt="Exemple de coupe"
294|              className="rounded-2xl shadow-lg w-full"
295|            />
296|          </div>
297|          <div>
298|            <span className="text-xs font-sans uppercase tracking-[0.2em] font-semibold text-[#C07C66]">Technologie avancée</span>
299|            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-stone-900 mt-4 mb-6">
300|              Une analyse morphologique précise
301|            </h2>
302|            <p className="font-sans text-stone-600 leading-relaxed mb-6">
303|              Notre intelligence artificielle GPT-5.2 analyse avec précision la forme de votre visage (ovale, ronde, carrée, allongée) et la texture de vos cheveux (lisses, ondulés, bouclés, crépus) pour vous proposer les coupes les plus flatteuses.
304|            </p>
305|            <p className="font-sans text-stone-600 leading-relaxed">
306|              Chaque recommandation est accompagnée d'une image générée par IA pour vous aider à visualiser le résultat final avant de passer chez votre coiffeur.
307|            </p>
308|          </div>
309|        </div>
310|      </section>
311|
312|      {/* Footer */}
313|      <footer className="py-12 px-6 bg-stone-900 text-stone-400" data-testid="footer">
314|        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
315|          <div className="flex items-center gap-2">
316|            <Sparkles className="w-5 h-5 text-[#C07C66]" strokeWidth={1.5} />
317|            <span className="font-serif text-lg text-white">L'Atelier IA</span>
318|          </div>
319|          <p className="font-sans text-sm">© 2026 L'Atelier IA. Tous droits réservés.</p>
320|        </div>
321|      </footer>
322|    </div>
323|  );
324|};
325|
326|// ============ Upload Page ============
327|const UploadPage = () => {
328|  const { user, trialStatus, fetchTrialStatus, login } = useAuth();
329|  const navigate = useNavigate();
330|  const [isDragging, setIsDragging] = useState(false);
331|  const [selectedFile, setSelectedFile] = useState(null);
332|  const [preview, setPreview] = useState(null);
333|  const [isAnalyzing, setIsAnalyzing] = useState(false);
334|  const [progress, setProgress] = useState(0);
335|  const fileInputRef = useRef(null);
336|
337|  const handleDragOver = (e) => {
338|    e.preventDefault();
339|    setIsDragging(true);
340|  };
341|
342|  const handleDragLeave = (e) => {
343|    e.preventDefault();
344|    setIsDragging(false);
345|  };
346|
347|  const handleDrop = (e) => {
348|    e.preventDefault();
349|    setIsDragging(false);
350|    const file = e.dataTransfer.files[0];
351|    if (file && file.type.startsWith('image/')) {
352|      handleFileSelect(file);
353|    } else {
354|      toast.error("Veuillez sélectionner une image valide");
355|    }
356|  };
357|
358|  const handleFileSelect = (file) => {
359|    if (!file.type.startsWith('image/')) {
360|      toast.error("Veuillez sélectionner une image valide (JPG, PNG, WebP)");
361|      return;
362|    }
363|    setSelectedFile(file);
364|    const reader = new FileReader();
365|    reader.onload = (e) => setPreview(e.target.result);
366|    reader.readAsDataURL(file);
367|  };
368|
369|  const handleAnalyze = async () => {
370|    if (!selectedFile) {
371|      toast.error("Veuillez d'abord sélectionner une photo");
372|      return;
373|    }
374|
375|    if (!user && trialStatus.remaining_trials <= 0) {
376|      toast.error("Limite d'essais atteinte. Veuillez vous connecter.");
377|      return;
378|    }
379|
380|    setIsAnalyzing(true);
381|    setProgress(0);
382|
383|    // Simulate progress
384|    const progressInterval = setInterval(() => {
385|      setProgress(prev => Math.min(prev + 10, 90));
386|    }, 500);
387|
388|    try {
389|      const formData = new FormData();
390|      formData.append('file', selectedFile);
391|
392|      const response = await axios.post(`${API}/analyze`, formData, {
393|        withCredentials: true,
394|        headers: { 'Content-Type': 'multipart/form-data' }
395|      });
396|
397|      clearInterval(progressInterval);
398|      setProgress(100);
399|
400|      // Navigate to results with analysis data
401|      setTimeout(() => {
402|        navigate('/results', { state: { analysis: response.data } });
403|      }, 500);
404|
405|      if (!user) {
406|        fetchTrialStatus();
407|      }
408|    } catch (error) {
409|      clearInterval(progressInterval);
410|      setIsAnalyzing(false);
411|      setProgress(0);
412|      
413|      if (error.response?.status === 403) {
414|        toast.error("Limite d'essais atteinte. Veuillez vous connecter pour continuer.");
415|      } else {
416|        toast.error(error.response?.data?.detail || "Erreur lors de l'analyse");
417|      }
418|    }
419|  };
420|
421|  return (
422|    <div className="min-h-screen bg-[#FAF9F6] pt-24 pb-12 px-6">
423|      <div className="max-w-3xl mx-auto">
424|        <div className="text-center mb-12 animate-fade-in-up">
425|          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-stone-900" data-testid="upload-title">
426|            Téléchargez une photo de votre visage
427|          </h1>
428|          <p className="mt-4 font-sans text-stone-600" data-testid="upload-subtitle">
429|            Assurez-vous que votre visage est bien éclairé et dégagé.
430|          </p>
431|        </div>
432|
433|        {/* Upload Zone */}
434|        <div 
435|          className={`upload-zone relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer ${
436|            isDragging ? 'border-[#C07C66] bg-[#C07C66]/5' : 'border-stone-300 hover:border-stone-400'
437|          } ${isAnalyzing ? 'pointer-events-none opacity-70' : ''}`}
438|          onDragOver={handleDragOver}
439|          onDragLeave={handleDragLeave}
440|          onDrop={handleDrop}
441|          onClick={() => !isAnalyzing && fileInputRef.current?.click()}
442|          data-testid="upload-zone"
443|        >
444|          <input
445|            ref={fileInputRef}
446|            type="file"
447|            accept="image/jpeg,image/png,image/webp"
448|            className="hidden"
449|            onChange={(e) => e.target.files[0] && handleFileSelect(e.target.files[0])}
450|            data-testid="file-input"
451|          />
452|
453|          {preview ? (
454|            <div className="space-y-6">
455|              <img 
456|                src={preview} 
457|                alt="Aperçu" 
458|                className={`max-h-80 mx-auto rounded-xl shadow-lg ${isAnalyzing ? 'animate-pulse-glow' : ''}`}
459|                data-testid="preview-image"
460|              />
461|              {!isAnalyzing && (
462|                <p className="font-sans text-sm text-stone-500">Cliquez pour changer de photo</p>
463|              )}
464|            </div>
465|          ) : (
466|            <div className="space-y-6">
467|              <img 
468|                src="https://static.prod-images.emergentagent.com/jobs/37dc1054-6309-4b63-b6f0-003555ddff4f/images/07f91ad9a353183c9d6cede92feb0cedacbdfba47fb306f61bd8d1250dd74cd7.png"
469|                alt="Placeholder"
470|                className="w-48 h-48 mx-auto opacity-60"
471|              />
472|              <div>
473|                <p className="font-sans text-stone-700 font-medium">
474|                  Glissez-déposez votre photo ici
475|                </p>
476|                <p className="font-sans text-sm text-stone-500 mt-2">
477|                  ou cliquez pour parcourir vos fichiers
478|                </p>
479|              </div>
480|              <div className="flex items-center justify-center gap-4 text-xs text-stone-400">
481|                <span>JPG</span>
482|                <span>•</span>
483|                <span>PNG</span>
484|                <span>•</span>
485|                <span>WebP</span>
486|              </div>
487|            </div>
488|          )}
489|
490|          {isAnalyzing && (
491|            <div className="absolute inset-0 bg-white/80 rounded-2xl flex flex-col items-center justify-center" data-testid="analyzing-overlay">
492|              <Loader2 className="w-12 h-12 animate-spin text-[#C07C66] mb-4" />
493|              <p className="font-sans text-stone-700 font-medium mb-4" data-testid="analyzing-text">L'IA analyse vos traits...</p>
494|              <div className="w-64">
495|                <Progress value={progress} className="h-2" />
496|              </div>
497|            </div>
498|          )}
499|        </div>
500|
501|        {/* Action Buttons */}
502|        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up stagger-1">
503|          <Button
504|            onClick={handleAnalyze}
505|            disabled={!selectedFile || isAnalyzing}
506|            className="bg-[#C07C66] hover:bg-[#A66854] text-white rounded-full px-8 py-6 text-lg font-sans disabled:opacity-50"
507|            data-testid="analyze-button"
508|          >
509|            {isAnalyzing ? (
510|              <>
511|                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
512|                Analyse en cours...
513|              </>
514|            ) : (
515|              <>
516|                <Sparkles className="w-5 h-5 mr-2" strokeWidth={1.5} />
517|                Analyser ma photo
518|              </>
519|            )}
520|          </Button>
521|        </div>
522|
523|        {/* Trial Info */}
524|        {!user && (
525|          <div className="mt-8 text-center animate-fade-in-up stagger-2">
526|            <p className="font-sans text-sm text-stone-500">
527|              {trialStatus.remaining_trials > 0 ? (
528|                <><span className="font-medium text-stone-700">{trialStatus.remaining_trials}</span> essais gratuits restants</>
529|              ) : (
530|                <span className="text-red-500">Limite d'essais atteinte</span>
531|              )}
532|            </p>
533|            {trialStatus.remaining_trials <= 1 && (
534|              <Button
535|                variant="link"
536|                onClick={login}
537|                className="text-[#C07C66] hover:text-[#A66854] mt-2"
538|                data-testid="login-prompt-button"
539|              >
540|                Connectez-vous pour des analyses illimitées
541|              </Button>
542|            )}
543|          </div>
544|        )}
545|      </div>
546|    </div>
547|  );
548|};
549|
550|// ============ Results Page ============
551|const ResultsPage = () => {
552|  const location = useLocation();
553|  const navigate = useNavigate();
554|  const { user } = useAuth();
555|  const [analysis, setAnalysis] = useState(location.state?.analysis || null);
556|  const [generatingImages, setGeneratingImages] = useState({});
557|  const [generatedImages, setGeneratedImages] = useState({});
558|  const [selectedGender, setSelectedGender] = useState("femme");
559|
560|  useEffect(() => {
561|    if (!analysis) {
562|      navigate('/upload');
563|    }
564|  }, [analysis, navigate]);
565|
566|  const generateHaircutImage = async (recommendation, index) => {
567|    setGeneratingImages(prev => ({ ...prev, [index]: true }));
568|    
569|    try {
570|      const response = await axios.post(`${API}/generate-haircut`, {
571|        face_shape: analysis.face_shape,
572|        hair_texture: analysis.hair_texture,
573|        haircut_name: recommendation.name,
574|        gender: selectedGender
575|      }, { withCredentials: true });
576|
577|      setGeneratedImages(prev => ({
578|        ...prev,
579|        [index]: `data:image/png;base64,${response.data.image_base64}`
580|      }));
581|      
582|      toast.success(`Image générée pour "${recommendation.name}"`);
583|    } catch (error) {
584|      toast.error("Erreur lors de la génération de l'image");
585|    } finally {
586|      setGeneratingImages(prev => ({ ...prev, [index]: false }));
587|    }
588|  };
589|
590|  if (!analysis) return null;
591|
592|  const faceShapeLabels = {
593|    ovale: "Ovale",
594|    ronde: "Ronde",
595|    carrée: "Carrée",
596|    allongée: "Allongée",
597|    coeur: "Cœur",
598|    diamant: "Diamant"
599|  };
600|
601|  const hairTextureLabels = {
602|    lisses: "Lisses",
603|    ondulés: "Ondulés",
604|    bouclés: "Bouclés",
605|    crépus: "Crépus"
606|  };
607|
608|  return (
609|    <div className="min-h-screen bg-[#FAF9F6] pt-24 pb-12 px-6">
610|      <div className="max-w-6xl mx-auto">
611|        <div className="text-center mb-12 animate-fade-in-up">
612|          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-stone-900" data-testid="results-title">
613|            Vos résultats d'analyse
614|          </h1>
615|          <p className="mt-4 font-sans text-stone-600">
616|            Découvrez les coupes qui vous correspondent le mieux
617|          </p>
618|        </div>
619|
620|        {/* Analysis Results - Bento Grid */}
621|        <div className="grid md:grid-cols-3 gap-6 mb-12">
622|          {/* Face Shape Card */}
623|          <Card className="bg-white border-stone-200 card-hover animate-fade-in-up stagger-1" data-testid="face-shape-result">
624|            <CardContent className="p-8">
625|              <span className="text-xs font-sans uppercase tracking-[0.2em] font-semibold text-stone-500">Forme du visage</span>
626|              <h3 className="font-serif text-3xl font-medium text-stone-900 mt-2" data-testid="face-shape-value">
627|                {faceShapeLabels[analysis.face_shape] || analysis.face_shape}
628|              </h3>
629|              <p className="font-sans text-sm text-stone-500 mt-2">
630|                Identifié par notre IA
631|              </p>
632|            </CardContent>
633|          </Card>
634|
635|          {/* Hair Texture Card */}
636|          <Card className="bg-white border-stone-200 card-hover animate-fade-in-up stagger-2" data-testid="hair-texture-result">
637|            <CardContent className="p-8">
638|              <span className="text-xs font-sans uppercase tracking-[0.2em] font-semibold text-stone-500">Texture des cheveux</span>
639|              <h3 className="font-serif text-3xl font-medium text-stone-900 mt-2" data-testid="hair-texture-value">
640|                {hairTextureLabels[analysis.hair_texture] || analysis.hair_texture}
641|              </h3>
642|              <p className="font-sans text-sm text-stone-500 mt-2">
643|                Analysé avec précision
644|              </p>
645|            </CardContent>
646|          </Card>
647|
648|          {/* Gender Selection Card */}
649|          <Card className="bg-white border-stone-200 card-hover animate-fade-in-up stagger-3" data-testid="gender-selection">
650|            <CardContent className="p-8">
651|              <span className="text-xs font-sans uppercase tracking-[0.2em] font-semibold text-stone-500">Genre pour les images</span>
652|              <div className="flex gap-2 mt-4">
653|                <Button
654|                  variant={selectedGender === "femme" ? "default" : "outline"}
655|                  onClick={() => setSelectedGender("femme")}
656|                  className={selectedGender === "femme" ? "bg-[#C07C66] hover:bg-[#A66854]" : ""}
657|                  data-testid="gender-female-button"
658|                >
659|                  Femme
660|                </Button>
661|                <Button
662|                  variant={selectedGender === "homme" ? "default" : "outline"}
663|                  onClick={() => setSelectedGender("homme")}
664|                  className={selectedGender === "homme" ? "bg-[#C07C66] hover:bg-[#A66854]" : ""}
665|                  data-testid="gender-male-button"
666|                >
667|                  Homme
668|                </Button>
669|              </div>
670|            </CardContent>
671|          </Card>
672|        </div>
673|
674|        {/* Recommendations */}
675|        <div className="animate-fade-in-up stagger-4">
676|          <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-stone-900 mb-8" data-testid="recommendations-title">
677|            Nos recommandations
678|          </h2>
679|
680|          <div className="grid md:grid-cols-3 gap-6">
681|            {analysis.recommendations?.map((rec, index) => (
682|              <Card key={index} className="bg-white border-stone-200 overflow-hidden card-hover" data-testid={`recommendation-card-${index}`}>
683|                <div className="aspect-square bg-stone-100 relative">
684|                  {generatedImages[index] ? (
685|                    <img 
686|                      src={generatedImages[index]} 
687|                      alt={rec.name}
688|                      className="w-full h-full object-cover"
689|                      data-testid={`generated-image-${index}`}
690|                    />
691|                  ) : (
692|                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
693|                      {generatingImages[index] ? (
694|                        <>
695|                          <Loader2 className="w-12 h-12 animate-spin text-[#C07C66] mb-4" />
696|                          <p className="font-sans text-sm text-stone-500">Génération en cours...</p>
697|                          <p className="font-sans text-xs text-stone-400 mt-1">(peut prendre jusqu'à 1 minute)</p>
698|                        </>
699|                      ) : (
700|                        <>
701|                          <Sparkles className="w-12 h-12 text-stone-300 mb-4" strokeWidth={1.5} />
702|                          <p className="font-sans text-sm text-stone-500">Cliquez pour générer l'image</p>
703|                        </>
704|                      )}
705|                    </div>
706|                  )}
707|                </div>
708|                <CardContent className="p-6">
709|                  <h3 className="font-serif text-xl font-medium text-stone-900 mb-2" data-testid={`recommendation-name-${index}`}>
710|                    {rec.name}
711|                  </h3>
712|                  <p className="font-sans text-sm text-stone-600 mb-4" data-testid={`recommendation-desc-${index}`}>
713|                    {rec.description}
714|                  </p>
715|                  {!generatedImages[index] && (
716|                    <Button
717|                      onClick={() => generateHaircutImage(rec, index)}
718|                      disabled={generatingImages[index]}
719|                      className="w-full bg-[#C07C66] hover:bg-[#A66854] text-white rounded-full"
720|                      data-testid={`generate-image-button-${index}`}
721|                    >
722|                      {generatingImages[index] ? (
723|                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
724|                      ) : (
725|                        <Sparkles className="w-4 h-4 mr-2" strokeWidth={1.5} />
726|                      )}
727|                      Générer l'image
728|                    </Button>
729|                  )}
730|                </CardContent>
731|              </Card>
732|            ))}
733|          </div>
734|        </div>
735|
736|        {/* Actions */}
737|        <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up stagger-5">
738|          <Button
739|            variant="outline"
740|            onClick={() => navigate('/upload')}
741|            className="border-stone-300 text-stone-700 hover:bg-stone-50 rounded-full px-8 py-6"
742|            data-testid="new-analysis-button"
743|          >
744|            <Upload className="w-5 h-5 mr-2" strokeWidth={1.5} />
745|            Nouvelle analyse
746|          </Button>
747|          
748|          {user && (
749|            <Button
750|              variant="outline"
751|              onClick={() => navigate('/history')}
752|              className="border-stone-300 text-stone-700 hover:bg-stone-50 rounded-full px-8 py-6"
753|              data-testid="view-history-button"
754|            >
755|              <History className="w-5 h-5 mr-2" strokeWidth={1.5} />
756|              Voir l'historique
757|            </Button>
758|          )}
759|        </div>
760|      </div>
761|    </div>
762|  );
763|};
764|
765|// ============ History Page ============
766|const HistoryPage = () => {
767|  const { user } = useAuth();
768|  const navigate = useNavigate();
769|  const [history, setHistory] = useState([]);
770|  const [loading, setLoading] = useState(true);
771|
772|  useEffect(() => {
773|    if (!user) {
774|      navigate('/');
775|      return;
776|    }
777|
778|    const fetchHistory = async () => {
779|      try {
780|        const response = await axios.get(`${API}/history`, { withCredentials: true });
781|        setHistory(response.data);
782|      } catch (error) {
783|        toast.error("Erreur lors du chargement de l'historique");
784|      } finally {
785|        setLoading(false);
786|      }
787|    };
788|
789|    fetchHistory();
790|  }, [user, navigate]);
791|
792|  const faceShapeLabels = {
793|    ovale: "Ovale",
794|    ronde: "Ronde",
795|    carrée: "Carrée",
796|    allongée: "Allongée",
797|    coeur: "Cœur",
798|    diamant: "Diamant"
799|  };
800|
801|  const hairTextureLabels = {
802|    lisses: "Lisses",
803|    ondulés: "Ondulés",
804|    bouclés: "Bouclés",
805|    crépus: "Crépus"
806|  };
807|
808|  return (
809|    <div className="min-h-screen bg-[#FAF9F6] pt-24 pb-12 px-6">
810|      <div className="max-w-4xl mx-auto">
811|        <div className="text-center mb-12 animate-fade-in-up">
812|          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-stone-900" data-testid="history-title">
813|            Votre historique
814|          </h1>
815|          <p className="mt-4 font-sans text-stone-600">
816|            Retrouvez toutes vos analyses précédentes
817|          </p>
818|        </div>
819|
820|        {loading ? (
821|          <div className="text-center py-12">
822|            <Loader2 className="w-12 h-12 animate-spin text-[#C07C66] mx-auto" />
823|          </div>
824|        ) : history.length === 0 ? (
825|          <Card className="bg-white border-stone-200" data-testid="empty-history">
826|            <CardContent className="p-12 text-center">
827|              <History className="w-16 h-16 text-stone-300 mx-auto mb-4" strokeWidth={1.5} />
828|              <h3 className="font-serif text-xl font-medium text-stone-900 mb-2">Aucune analyse</h3>
829|              <p className="font-sans text-stone-600 mb-6">Vous n'avez pas encore effectué d'analyse.</p>
830|              <Button
831|                onClick={() => navigate('/upload')}
832|                className="bg-[#C07C66] hover:bg-[#A66854] text-white rounded-full"
833|                data-testid="start-first-analysis-button"
834|              >
835|                Commencer ma première analyse
836|              </Button>
837|            </CardContent>
838|          </Card>
839|        ) : (
840|          <div className="space-y-4">
841|            {history.map((item, index) => (
842|              <Card 
843|                key={item.analysis_id} 
844|                className="bg-white border-stone-200 card-hover cursor-pointer"
845|                onClick={() => navigate('/results', { state: { analysis: item } })}
846|                data-testid={`history-item-${index}`}
847|              >
848|                <CardContent className="p-6 flex items-center justify-between">
849|                  <div className="flex items-center gap-6">
850|                    <div className="w-16 h-16 rounded-full bg-[#C07C66]/10 flex items-center justify-center">
851|                      <User className="w-8 h-8 text-[#C07C66]" strokeWidth={1.5} />
852|                    </div>
853|                    <div>
854|                      <div className="flex gap-3 mb-1">
855|                        <span className="font-sans text-sm font-medium text-stone-900">
856|                          {faceShapeLabels[item.face_shape] || item.face_shape}
857|                        </span>
858|                        <span className="text-stone-300">•</span>
859|                        <span className="font-sans text-sm font-medium text-stone-900">
860|                          {hairTextureLabels[item.hair_texture] || item.hair_texture}
861|                        </span>
862|                      </div>
863|                      <p className="font-sans text-sm text-stone-500">
864|                        {new Date(item.created_at).toLocaleDateString('fr-FR', {
865|                          day: 'numeric',
866|                          month: 'long',
867|                          year: 'numeric',
868|                          hour: '2-digit',
869|                          minute: '2-digit'
870|                        })}
871|                      </p>
872|                    </div>
873|                  </div>
874|                  <ArrowRight className="w-5 h-5 text-stone-400" strokeWidth={1.5} />
875|                </CardContent>
876|              </Card>
877|            ))}
878|          </div>
879|        )}
880|
881|        <div className="mt-8 text-center">
882|          <Button
883|            variant="outline"
884|            onClick={() => navigate('/upload')}
885|            className="border-stone-300 text-stone-700 hover:bg-stone-50 rounded-full px-8"
886|            data-testid="new-analysis-from-history-button"
887|          >
888|            <Upload className="w-4 h-4 mr-2" strokeWidth={1.5} />
889|            Nouvelle analyse
890|          </Button>
891|        </div>
892|      </div>
893|    </div>
894|  );
895|};
896|
897|// ============ Dashboard (Redirects to Upload) ============
898|const Dashboard = () => {
899|  const navigate = useNavigate();
900|  const location = useLocation();
901|  
902|  useEffect(() => {
903|    // If we have user data from auth callback, proceed to upload
904|    navigate('/upload');
905|  }, [navigate]);
906|
907|  return (
908|    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
909|      <Loader2 className="w-12 h-12 animate-spin text-[#C07C66]" />
910|    </div>
911|  );
912|};
913|
914|// ============ App Router ============
915|function AppRouter() {
916|  const location = useLocation();
917|  
918|  // Check URL fragment for session_id synchronously during render
919|  if (location.hash?.includes('session_id=')) {
920|    return <AuthCallback />;
921|  }
922|
923|  return (
924|    <>
925|      <Header />
926|      <Routes>
927|        <Route path="/" element={<LandingPage />} />
928|        <Route path="/upload" element={<UploadPage />} />
929|        <Route path="/results" element={<ResultsPage />} />
930|        <Route path="/history" element={<HistoryPage />} />
931|        <Route path="/dashboard" element={<Dashboard />} />
932|      </Routes>
933|    </>
934|  );
935|}
936|
937|// ============ Main App ============
938|function App() {
939|  return (
940|    <BrowserRouter>
941|      <AuthProvider>
942|        <Toaster richColors position="top-center" />
943|        <AppRouter />
944|      </AuthProvider>
945|    </BrowserRouter>
946|  );
947|}
948|
949|export default App;
950|
[End of file]