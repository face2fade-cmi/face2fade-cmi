Voici tout le code de l'application **L'Atelier IA** :
Action: file_editor view /app/backend/server.py
Observation: [Showing lines 1-412 of 412 total] /app/backend/server.py:
1|from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File
2|from fastapi.responses import JSONResponse
3|from dotenv import load_dotenv
4|from starlette.middleware.cors import CORSMiddleware
5|from motor.motor_asyncio import AsyncIOMotorClient
6|import os
7|import logging
8|from pathlib import Path
9|from pydantic import BaseModel, Field
10|from typing import List, Optional
11|import uuid
12|import base64
13|import httpx
14|from datetime import datetime, timezone, timedelta
15|import json
16|
17|ROOT_DIR = Path(__file__).parent
18|load_dotenv(ROOT_DIR / '.env')
19|
20|# MongoDB connection
21|mongo_url = os.environ.get('MONGO_URL')
22|if not mongo_url:
23|    raise ValueError("MONGO_URL environment variable is required")
24|client = AsyncIOMotorClient(mongo_url)
25|db = client[os.environ.get('DB_NAME', 'test_database')]
26|
27|# Config
28|EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
29|ANONYMOUS_TRIAL_LIMIT = int(os.environ.get('ANONYMOUS_TRIAL_LIMIT', '3'))
30|
31|app = FastAPI()
32|api_router = APIRouter(prefix="/api")
33|
34|# Configure logging
35|logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
36|logger = logging.getLogger(__name__)
37|
38|# ============ Models ============
39|
40|class UserResponse(BaseModel):
41|    user_id: str
42|    email: str
43|    name: str
44|    picture: Optional[str] = None
45|    created_at: Optional[str] = None
46|
47|class AnalysisResult(BaseModel):
48|    analysis_id: str
49|    user_id: Optional[str] = None
50|    face_shape: str
51|    hair_texture: str
52|    recommendations: List[dict]
53|    original_image: Optional[str] = None
54|    created_at: str
55|
56|class TrialStatus(BaseModel):
57|    remaining_trials: int
58|    limit: int
59|
60|# ============ Auth Routes ============
61|
62|@api_router.post("/auth/session")
63|async def exchange_session(request: Request, response: Response):
64|    """Exchange session_id from Google OAuth for session_token"""
65|    try:
66|        body = await request.json()
67|        session_id = body.get("session_id")
68|        if not session_id:
69|            raise HTTPException(status_code=400, detail="session_id required")
70|        
71|        # Call Emergent Auth to get session data
72|        async with httpx.AsyncClient() as client_http:
73|            auth_response = await client_http.get(
74|                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
75|                headers={"X-Session-ID": session_id}
76|            )
77|            if auth_response.status_code != 200:
78|                raise HTTPException(status_code=401, detail="Invalid session_id")
79|            
80|            session_data = auth_response.json()
81|        
82|        # Extract user data
83|        email = session_data.get("email")
84|        name = session_data.get("name", "")
85|        picture = session_data.get("picture", "")
86|        session_token = session_data.get("session_token")
87|        
88|        # Check if user exists, if not create
89|        existing_user = await db.users.find_one({"email": email}, {"_id": 0})
90|        if existing_user:
91|            user_id = existing_user["user_id"]
92|            # Update user data
93|            await db.users.update_one(
94|                {"email": email},
95|                {"$set": {"name": name, "picture": picture, "updated_at": datetime.now(timezone.utc).isoformat()}}
96|            )
97|        else:
98|            user_id = f"user_{uuid.uuid4().hex[:12]}"
99|            await db.users.insert_one({
100|                "user_id": user_id,
101|                "email": email,
102|                "name": name,
103|                "picture": picture,
104|                "created_at": datetime.now(timezone.utc).isoformat()
105|            })
106|        
107|        # Store session
108|        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
109|        await db.user_sessions.insert_one({
110|            "user_id": user_id,
111|            "session_token": session_token,
112|            "expires_at": expires_at.isoformat(),
113|            "created_at": datetime.now(timezone.utc).isoformat()
114|        })
115|        
116|        # Set cookie
117|        response.set_cookie(
118|            key="session_token",
119|            value=session_token,
120|            httponly=True,
121|            secure=True,
122|            samesite="none",
123|            path="/",
124|            max_age=7*24*60*60
125|        )
126|        
127|        return {"user_id": user_id, "email": email, "name": name, "picture": picture}
128|    except HTTPException:
129|        raise
130|    except Exception as e:
131|        logger.error(f"Session exchange error: {e}")
132|        raise HTTPException(status_code=500, detail=str(e))
133|
134|@api_router.get("/auth/me", response_model=UserResponse)
135|async def get_current_user(request: Request):
136|    """Get current authenticated user"""
137|    session_token = request.cookies.get("session_token")
138|    if not session_token:
139|        auth_header = request.headers.get("Authorization")
140|        if auth_header and auth_header.startswith("Bearer "):
141|            session_token = auth_header[7:]
142|    
143|    if not session_token:
144|        raise HTTPException(status_code=401, detail="Not authenticated")
145|    
146|    # Find session
147|    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
148|    if not session_doc:
149|        raise HTTPException(status_code=401, detail="Invalid session")
150|    
151|    # Check expiry
152|    expires_at = session_doc.get("expires_at")
153|    if isinstance(expires_at, str):
154|        expires_at = datetime.fromisoformat(expires_at.replace("Z", "+00:00"))
155|    if expires_at.tzinfo is None:
156|        expires_at = expires_at.replace(tzinfo=timezone.utc)
157|    if expires_at < datetime.now(timezone.utc):
158|        raise HTTPException(status_code=401, detail="Session expired")
159|    
160|    # Get user
161|    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
162|    if not user_doc:
163|        raise HTTPException(status_code=404, detail="User not found")
164|    
165|    return UserResponse(**user_doc)
166|
167|@api_router.post("/auth/logout")
168|async def logout(request: Request, response: Response):
169|    """Logout user"""
170|    session_token = request.cookies.get("session_token")
171|    if session_token:
172|        await db.user_sessions.delete_one({"session_token": session_token})
173|    response.delete_cookie(key="session_token", path="/", secure=True, samesite="none")
174|    return {"message": "Logged out"}
175|
176|# ============ Anonymous Trials ============
177|
178|@api_router.get("/trials/status", response_model=TrialStatus)
179|async def get_trial_status(request: Request):
180|    """Get anonymous trial status based on IP"""
181|    client_ip = request.client.host if request.client else "unknown"
182|    forwarded = request.headers.get("X-Forwarded-For")
183|    if forwarded:
184|        client_ip = forwarded.split(",")[0].strip()
185|    
186|    trial_doc = await db.anonymous_trials.find_one({"ip": client_ip}, {"_id": 0})
187|    used = trial_doc.get("used", 0) if trial_doc else 0
188|    
189|    return TrialStatus(remaining_trials=max(0, ANONYMOUS_TRIAL_LIMIT - used), limit=ANONYMOUS_TRIAL_LIMIT)
190|
191|async def increment_trial(request: Request):
192|    """Increment trial count for anonymous user"""
193|    client_ip = request.client.host if request.client else "unknown"
194|    forwarded = request.headers.get("X-Forwarded-For")
195|    if forwarded:
196|        client_ip = forwarded.split(",")[0].strip()
197|    
198|    await db.anonymous_trials.update_one(
199|        {"ip": client_ip},
200|        {"$inc": {"used": 1}, "$set": {"last_used": datetime.now(timezone.utc).isoformat()}},
201|        upsert=True
202|    )
203|
204|async def check_trial_limit(request: Request) -> bool:
205|    """Check if anonymous user has trials left"""
206|    client_ip = request.client.host if request.client else "unknown"
207|    forwarded = request.headers.get("X-Forwarded-For")
208|    if forwarded:
209|        client_ip = forwarded.split(",")[0].strip()
210|    
211|    trial_doc = await db.anonymous_trials.find_one({"ip": client_ip}, {"_id": 0})
212|    used = trial_doc.get("used", 0) if trial_doc else 0
213|    return used < ANONYMOUS_TRIAL_LIMIT
214|
215|# ============ AI Analysis ============
216|
217|@api_router.post("/analyze")
218|async def analyze_face(request: Request, file: UploadFile = File(...)):
219|    """Analyze face shape and hair texture from uploaded image"""
220|    # Check auth or trial limit
221|    session_token = request.cookies.get("session_token")
222|    user_id = None
223|    
224|    if session_token:
225|        session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
226|        if session_doc:
227|            user_id = session_doc.get("user_id")
228|    
229|    if not user_id:
230|        # Anonymous user - check trial limit
231|        has_trials = await check_trial_limit(request)
232|        if not has_trials:
233|            raise HTTPException(status_code=403, detail="Limite d'essais atteinte. Veuillez vous connecter pour continuer.")
234|    
235|    try:
236|        # Read and encode image
237|        contents = await file.read()
238|        image_base64 = base64.b64encode(contents).decode('utf-8')
239|        
240|        # Determine mime type
241|        content_type = file.content_type or "image/jpeg"
242|        if "png" in content_type.lower():
243|            mime_type = "image/png"
244|        elif "webp" in content_type.lower():
245|            mime_type = "image/webp"
246|        else:
247|            mime_type = "image/jpeg"
248|        
249|        # Analyze with GPT-5.2 Vision
250|        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
251|        
252|        chat = LlmChat(
253|            api_key=EMERGENT_LLM_KEY,
254|            session_id=f"analysis_{uuid.uuid4().hex[:8]}",
255|            system_message="""Tu es un expert en coiffure et morphologie faciale. Analyse l'image fournie et détermine:
256|1. La forme du visage parmi: ovale, ronde, carrée, allongée, coeur, diamant
257|2. La texture des cheveux parmi: lisses, ondulés, bouclés, crépus
258|
259|Réponds UNIQUEMENT en JSON valide avec ce format exact:
260|{
261|  "face_shape": "ovale|ronde|carrée|allongée|coeur|diamant",
262|  "hair_texture": "lisses|ondulés|bouclés|crépus",
263|  "recommendations": [
264|    {"name": "Nom de la coupe 1", "description": "Description courte de pourquoi cette coupe convient"},
265|    {"name": "Nom de la coupe 2", "description": "Description courte"},
266|    {"name": "Nom de la coupe 3", "description": "Description courte"}
267|  ]
268|}"""
269|        ).with_model("openai", "gpt-5.2")
270|        
271|        image_content = ImageContent(image_base64=image_base64)
272|        user_message = UserMessage(
273|            text="Analyse cette photo de visage et recommande 3 coupes de cheveux adaptées à la morphologie et texture de cheveux.",
274|            file_contents=[image_content]
275|        )
276|        
277|        response = await chat.send_message(user_message)
278|        
279|        # Parse JSON response
280|        # Clean response - extract JSON
281|        response_text = response.strip()
282|        if response_text.startswith("```"):
283|            response_text = response_text.split("```")[1]
284|            if response_text.startswith("json"):
285|                response_text = response_text[4:]
286|        response_text = response_text.strip()
287|        
288|        analysis = json.loads(response_text)
289|        
290|        # Create analysis record
291|        analysis_id = f"analysis_{uuid.uuid4().hex[:12]}"
292|        analysis_record = {
293|            "analysis_id": analysis_id,
294|            "user_id": user_id,
295|            "face_shape": analysis.get("face_shape", "ovale"),
296|            "hair_texture": analysis.get("hair_texture", "lisses"),
297|            "recommendations": analysis.get("recommendations", []),
298|            "original_image": f"data:{mime_type};base64,{image_base64[:100]}...",  # Store reference only
299|            "created_at": datetime.now(timezone.utc).isoformat()
300|        }
301|        
302|        await db.analyses.insert_one(analysis_record)
303|        
304|        # Increment trial for anonymous user
305|        if not user_id:
306|            await increment_trial(request)
307|        
308|        # Return clean response without MongoDB _id and original_image
309|        response_data = {
310|            "analysis_id": analysis_record["analysis_id"],
311|            "user_id": analysis_record["user_id"],
312|            "face_shape": analysis_record["face_shape"],
313|            "hair_texture": analysis_record["hair_texture"],
314|            "recommendations": analysis_record["recommendations"],
315|            "created_at": analysis_record["created_at"]
316|        }
317|        return response_data
318|        
319|    except json.JSONDecodeError as e:
320|        logger.error(f"JSON parse error: {e}, response: {response}")
321|        raise HTTPException(status_code=500, detail="Erreur lors de l'analyse. Veuillez réessayer.")
322|    except Exception as e:
323|        logger.error(f"Analysis error: {e}")
324|        raise HTTPException(status_code=500, detail=str(e))
325|
326|@api_router.post("/generate-haircut")
327|async def generate_haircut_image(request: Request):
328|    """Generate AI image of recommended haircut"""
329|    try:
330|        body = await request.json()
331|        face_shape = body.get("face_shape", "ovale")
332|        hair_texture = body.get("hair_texture", "lisses")
333|        haircut_name = body.get("haircut_name", "coupe moderne")
334|        gender = body.get("gender", "femme")
335|        
336|        from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
337|        
338|        image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
339|        
340|        prompt = f"""Portrait photo réaliste d'une {gender} avec un visage {face_shape} et des cheveux {hair_texture}, 
341|montrant une coupe de cheveux style "{haircut_name}". 
342|Photo de haute qualité, éclairage professionnel de salon de coiffure, 
343|fond neutre, mise au point sur la coiffure. Style élégant et moderne."""
344|        
345|        images = await image_gen.generate_images(
346|            prompt=prompt,
347|            model="gpt-image-1",
348|            number_of_images=1
349|        )
350|        
351|        if images and len(images) > 0:
352|            image_base64 = base64.b64encode(images[0]).decode('utf-8')
353|            return {"image_base64": image_base64, "haircut_name": haircut_name}
354|        else:
355|            raise HTTPException(status_code=500, detail="Aucune image générée")
356|            
357|    except Exception as e:
358|        logger.error(f"Image generation error: {e}")
359|        raise HTTPException(status_code=500, detail=str(e))
360|
361|# ============ History ============
362|
363|@api_router.get("/history", response_model=List[AnalysisResult])
364|async def get_history(request: Request):
365|    """Get analysis history for authenticated user"""
366|    session_token = request.cookies.get("session_token")
367|    if not session_token:
368|        auth_header = request.headers.get("Authorization")
369|        if auth_header and auth_header.startswith("Bearer "):
370|            session_token = auth_header[7:]
371|    
372|    if not session_token:
373|        raise HTTPException(status_code=401, detail="Authentification requise pour voir l'historique")
374|    
375|    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
376|    if not session_doc:
377|        raise HTTPException(status_code=401, detail="Session invalide")
378|    
379|    user_id = session_doc.get("user_id")
380|    
381|    analyses = await db.analyses.find(
382|        {"user_id": user_id},
383|        {"_id": 0, "original_image": 0}
384|    ).sort("created_at", -1).to_list(50)
385|    
386|    return analyses
387|
388|# ============ Health Check ============
389|
390|@api_router.get("/")
391|async def root():
392|    return {"message": "L'Atelier IA API", "status": "running"}
393|
394|@api_router.get("/health")
395|async def health():
396|    return {"status": "healthy"}
397|
398|# Include router
399|app.include_router(api_router)
400|
401|app.add_middleware(
402|    CORSMiddleware,
403|    allow_credentials=True,
404|    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
405|    allow_methods=["*"],
406|    allow_headers=["*"],
407|)
408|
409|@app.on_event("shutdown")
410|async def shutdown_db_client():
411|    client.close()
412|
[End of file]