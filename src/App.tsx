import { useState, useEffect, useMemo } from 'react';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { useCamera } from './hooks/useCamera';
import { Mic, MicOff, Camera, CameraOff, Save, Trash2, Settings, Activity, Image as ImageIcon, Zap, Flag, Flame, Wind, CarFront } from 'lucide-react';
import { motion } from 'motion/react';

interface Record {
  id: string;
  timestamp: number;
  rpm: number;
  speed: number;
  gearRatio: number;
  tireDiameter: number;
  photo: string | null;
  notes: string;
}

export default function App() {
  const { rpm, isRecording, startRecording, stopRecording, error: audioError, chartData } = useAudioAnalyzer();
  const { videoRef, canvasRef, photo, isCameraActive, startCamera, stopCamera, takePhoto, clearPhoto, error: cameraError } = useCamera();

  const [gearRatio, setGearRatio] = useState<number>(3.5);
  const [tireDiameter, setTireDiameter] = useState<number>(26); // mm
  const [records, setRecords] = useState<Record[]>([]);
  const [notes, setNotes] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Load records from local storage on mount
  useEffect(() => {
    const savedRecords = localStorage.getItem('mini4wd_records');
    if (savedRecords) {
      try {
        setRecords(JSON.parse(savedRecords));
      } catch (e) {
        console.error('Failed to parse saved records', e);
      }
    }
  }, []);

  // Save records to local storage when they change
  useEffect(() => {
    localStorage.setItem('mini4wd_records', JSON.stringify(records));
  }, [records]);

  const theoreticalSpeed = useMemo(() => {
    if (rpm === 0) return 0;
    // Speed (km/h) = (RPM / Gear Ratio) * (Tire Circumference in mm) * 60 / 1,000,000
    const circumference = tireDiameter * Math.PI;
    const speed = (rpm / gearRatio) * circumference * 60 / 1000000;
    return Number(speed.toFixed(2));
  }, [rpm, gearRatio, tireDiameter]);

  const handleSaveRecord = () => {
    if (rpm === 0 && !photo) return; // Don't save empty records
    
    const newRecord: Record = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      rpm,
      speed: theoreticalSpeed,
      gearRatio,
      tireDiameter,
      photo,
      notes,
    };
    
    setRecords([newRecord, ...records]);
    setNotes('');
  };

  const handleDeleteRecord = (id: string) => {
    setRecords(records.filter(record => record.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-red-500/30 relative overflow-hidden">
      {/* Background Track Lines */}
      <div className="fixed inset-0 pointer-events-none opacity-5 z-0 flex justify-center">
        <div className="w-px h-full bg-white mx-8"></div>
        <div className="w-px h-full bg-white mx-8"></div>
        <div className="w-px h-full bg-white mx-8"></div>
        <div className="w-px h-full bg-white mx-8"></div>
      </div>

      {/* Header - Let's & Go Theme */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b-4 border-red-600 p-4 shadow-[0_4px_20px_rgba(0,0,0,0.5)] overflow-hidden">
        {/* Checkered Flag Border Bottom */}
        <div className="absolute bottom-0 left-0 w-full h-1.5 bg-[repeating-linear-gradient(90deg,#000_0,#000_15px,#fff_15px,#fff_30px)] opacity-50"></div>
        
        {/* TRF Victorys V Logo Background */}
        <div className="absolute top-0 right-10 w-32 h-32 opacity-10 pointer-events-none flex items-center justify-center">
          <div className="text-9xl font-black italic text-white transform -skew-x-12">V</div>
        </div>

        <div className="max-w-4xl mx-auto flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-red-600 via-white to-blue-600 p-2 rounded-lg shadow-lg transform -skew-x-12 border-2 border-slate-800 relative">
              <CarFront className="w-6 h-6 text-slate-900 fill-white transform skew-x-12 relative z-10" />
              <Flag className="w-4 h-4 text-red-600 absolute bottom-1 right-1 transform skew-x-12 z-0 opacity-50" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-white to-red-500 drop-shadow-sm">
                爆走兄弟レッツ&ゴー!!
              </h1>
              <div className="text-xs font-bold tracking-widest text-slate-400 uppercase flex items-center gap-2">
                <span>TRF Victorys</span>
                <span className="w-1 h-1 rounded-full bg-yellow-500"></span>
                <span>Mini 4WD RPM Checker</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-24 relative z-10">
        
        {/* RPM Analyzer Section - GO SEIBA (MAGNUM) THEME */}
        <section className={`bg-slate-900 border-2 border-blue-600/50 rounded-2xl p-6 shadow-[0_0_30px_rgba(37,99,235,0.15)] relative overflow-hidden ${isRecording ? 'bg-speed-lines animate-speed-lines' : ''}`}>
          {/* Decorative background stripes (Magnum Blue) */}
          <div className="absolute top-0 right-0 w-64 h-full opacity-10 pointer-events-none flex justify-end">
            <div className="w-16 h-full bg-blue-500 transform -skew-x-12 mr-4"></div>
            <div className="w-8 h-full bg-blue-400 transform -skew-x-12 mr-8"></div>
          </div>
          
          <div className="absolute -top-10 -right-10 text-blue-500/5 pointer-events-none">
            <Wind className="w-64 h-64" />
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 relative z-10 gap-4">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2 text-white">
                <Activity className="w-5 h-5 text-blue-500" />
                Acoustic RPM Analyzer
              </h2>
              <div className="text-xs text-blue-500/60 font-mono mt-1">
                Motor Sound Detection
              </div>
            </div>
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`relative overflow-hidden flex items-center justify-center gap-2 px-8 py-3 rounded-full font-black italic tracking-wider transition-all shadow-lg transform hover:scale-105 active:scale-95 group ${
                isRecording 
                  ? 'bg-red-600 text-white hover:bg-red-500 shadow-red-600/30' 
                  : 'bg-blue-600 text-white hover:bg-blue-500 shadow-blue-600/30'
              }`}
            >
              {!isRecording && (
                <img 
                  src="https://picsum.photos/seed/magnum-saber-mini4wd/200/100" 
                  alt="Magnum" 
                  className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-overlay group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {isRecording ? (
                  <>
                    <MicOff className="w-4 h-4" /> STOP RECORDING
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" /> MAGNUM TORNADO! (START)
                  </>
                )}
              </span>
            </button>
          </div>

          {audioError && (
            <div className="p-3 mb-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm relative z-10 font-bold">
              {audioError}
            </div>
          )}

          <div className="flex flex-col gap-8 items-center justify-center py-4 relative z-10">
            <div className="text-center">
              <div className={`text-7xl md:text-9xl font-mono font-black tracking-tighter text-white drop-shadow-[0_0_25px_rgba(59,130,246,0.6)] ${rpm > 30000 ? 'animate-magnum-tornado text-blue-100' : ''}`}>
                {rpm > 0 ? rpm.toLocaleString() : '---'}
              </div>
              <div className="text-blue-500 font-black italic tracking-widest text-lg mt-2 uppercase flex items-center justify-center gap-2">
                <Zap className="w-5 h-5" /> RPM
              </div>
            </div>
            
            <div className="w-full h-48 bg-slate-950 rounded-xl overflow-hidden relative border-2 border-slate-800 flex flex-col shadow-inner">
              {isRecording && chartData.length > 0 ? (
                <>
                  <div className="flex-grow flex items-end justify-between px-2 gap-[2px] pt-4">
                    {chartData.map((point, i) => (
                      <div 
                        key={i} 
                        className={`w-full rounded-t-sm transition-all duration-75 ${
                          point.isPeak 
                            ? 'bg-white shadow-[0_0_20px_rgba(255,255,255,0.9)] z-10' 
                            : 'bg-blue-600/60'
                        }`}
                        style={{ height: `${Math.max(2, (point.amplitude / 255) * 100)}%` }}
                      />
                    ))}
                  </div>
                  {/* X-Axis Labels */}
                  <div className="h-8 border-t border-slate-800 flex justify-between items-center px-2 text-[10px] md:text-xs text-blue-500/70 font-mono font-bold bg-slate-900/50">
                    <span>10k</span>
                    <span>20k</span>
                    <span>30k</span>
                    <span>40k</span>
                    <span>50k</span>
                    <span>60k</span>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-600 font-mono font-bold">
                  <Wind className="w-10 h-10 mb-2 opacity-30 text-blue-500" />
                  <span className="italic">Awaiting Magnum's Roar...</span>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Configuration & Speed Section - RETSU SEIBA (SONIC) THEME */}
          <section className="bg-slate-900 border-2 border-red-600/50 rounded-2xl p-6 shadow-[0_0_30px_rgba(220,38,38,0.15)] flex flex-col relative overflow-hidden animate-sonic-glow">
            {/* Decorative background stripes (Sonic Red) */}
            <div className="absolute top-0 right-0 w-48 h-full opacity-10 pointer-events-none flex justify-end">
              <div className="w-12 h-full bg-red-500 transform -skew-x-12 mr-2"></div>
              <div className="w-4 h-full bg-green-500 transform -skew-x-12 mr-6"></div>
            </div>

            <div className="absolute -bottom-10 -right-10 text-red-500/5 pointer-events-none">
              <Flame className="w-48 h-48" />
            </div>

            <div className="mb-6 relative z-10">
              <h2 className="text-lg font-bold flex items-center gap-2 text-white">
                <Settings className="w-5 h-5 text-red-500" />
                Machine Setup
              </h2>
              <div className="text-xs text-red-500/60 font-mono mt-1">
                Gear & Tire Configuration
              </div>
            </div>
            
            <div className="space-y-5 flex-grow relative z-10">
              <div>
                <label className="block text-sm font-bold text-red-400/80 mb-2 uppercase tracking-wider">Gear Ratio (齿轮比)</label>
                <select 
                  value={gearRatio} 
                  onChange={(e) => setGearRatio(Number(e.target.value))}
                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-4 py-3 text-white font-bold focus:outline-none focus:border-red-500 transition-colors appearance-none"
                >
                  <option value={3.5}>3.5:1 (超速齿轮 - 绿/粉)</option>
                  <option value={3.7}>3.7:1 (高速齿轮 - 黄/粉)</option>
                  <option value={4.0}>4.0:1 (标准齿轮 - 黑/棕)</option>
                  <option value={4.2}>4.2:1 (力量齿轮 - 红/棕)</option>
                  <option value={5.0}>5.0:1 (超强力齿轮 - 蓝/绿)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-red-400/80 mb-2 uppercase tracking-wider">Tire Diameter (轮胎直径 mm)</label>
                <div className="flex gap-3">
                  <input 
                    type="number" 
                    value={tireDiameter} 
                    onChange={(e) => setTireDiameter(Number(e.target.value))}
                    className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-4 py-3 text-white font-bold focus:outline-none focus:border-red-500 transition-colors"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => setTireDiameter(24)} className="px-3 py-2 bg-slate-800 rounded-xl text-xs font-bold hover:bg-red-900/50 hover:text-red-400 transition-colors flex flex-col items-center"><span className="text-[10px] text-slate-400">小径</span>24</button>
                    <button onClick={() => setTireDiameter(26)} className="px-3 py-2 bg-slate-800 rounded-xl text-xs font-bold hover:bg-red-900/50 hover:text-red-400 transition-colors flex flex-col items-center"><span className="text-[10px] text-slate-400">中径</span>26</button>
                    <button onClick={() => setTireDiameter(31)} className="px-3 py-2 bg-slate-800 rounded-xl text-xs font-bold hover:bg-red-900/50 hover:text-red-400 transition-colors flex flex-col items-center"><span className="text-[10px] text-slate-400">大径</span>31</button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t-2 border-slate-800 text-center bg-slate-950/50 rounded-xl p-4 relative z-10 overflow-hidden group">
              <img 
                src="https://picsum.photos/seed/sonic-saber-mini4wd/400/200" 
                alt="Sonic" 
                className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="relative z-10">
                <div className="text-5xl font-mono font-black text-white drop-shadow-[0_0_15px_rgba(220,38,38,0.5)]">
                  {theoreticalSpeed > 0 ? theoreticalSpeed : '0.00'}
                </div>
                <div className="text-red-500 font-black italic tracking-widest text-sm mt-2 uppercase flex items-center justify-center gap-2">
                  <Flame className="w-4 h-4" /> Sonic Speed (km/h)
                </div>
              </div>
            </div>
          </section>

          {/* Camera Section - MINI 4WD FIGHTER THEME */}
          <section className="bg-slate-900 border-2 border-yellow-500/50 rounded-2xl p-6 shadow-[0_0_30px_rgba(234,179,8,0.1)] flex flex-col relative overflow-hidden">
            {/* Decorative background stripes (Fighter Yellow/Black) */}
            <div className="absolute top-0 right-0 w-full h-full opacity-5 pointer-events-none flex flex-col justify-around">
              <div className="w-full h-4 bg-yellow-500 transform -skew-y-6"></div>
              <div className="w-full h-4 bg-yellow-500 transform -skew-y-6"></div>
              <div className="w-full h-4 bg-yellow-500 transform -skew-y-6"></div>
            </div>

            <div className="flex flex-col mb-4 relative z-10">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold flex items-center gap-2 text-white">
                  <Camera className="w-5 h-5 text-yellow-500" />
                  Scrutineering (车检)
                </h2>
                <div className="flex gap-2">
                  {!photo && (
                    <button
                      onClick={isCameraActive ? stopCamera : startCamera}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-yellow-500"
                      title={isCameraActive ? "Stop Camera" : "Start Camera"}
                    >
                      {isCameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                    </button>
                  )}
                  {isCameraActive && !photo && (
                    <button
                      onClick={takePhoto}
                      className="px-4 py-2 rounded-xl bg-yellow-500 text-slate-950 font-black italic tracking-wider hover:bg-yellow-400 transition-colors text-sm shadow-[0_0_15px_rgba(234,179,8,0.4)]"
                    >
                      CAPTURE
                    </button>
                  )}
                  {photo && (
                    <button
                      onClick={clearPhoto}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition-colors text-sm"
                    >
                      Retake
                    </button>
                  )}
                </div>
              </div>
            </div>

            {cameraError && (
              <div className="p-3 mb-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm relative z-10 font-bold">
                {cameraError}
              </div>
            )}

            <div className="flex-grow bg-slate-950 rounded-xl overflow-hidden relative border-2 border-slate-800 flex items-center justify-center min-h-[200px] z-10 group">
              {!isCameraActive && !photo && (
                <div className="text-slate-600 flex flex-col items-center justify-center gap-3 font-bold absolute inset-0 w-full h-full">
                  <img 
                    src="https://picsum.photos/seed/mini4wd-fighter-check/400/300" 
                    alt="Fighter" 
                    className="absolute inset-0 w-full h-full object-cover opacity-20 grayscale group-hover:grayscale-0 transition-all duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="relative z-10 flex flex-col items-center bg-slate-950/60 p-4 rounded-xl backdrop-blur-sm border border-slate-800/50">
                    <Camera className="w-10 h-10 mb-2 text-yellow-500" />
                    <span className="text-sm uppercase tracking-wider italic text-yellow-500/80">Fighter's Camera Inactive</span>
                  </div>
                </div>
              )}
              
              {/* Hidden canvas for capturing */}
              <canvas ref={canvasRef} className="hidden" />
              
              {/* Video preview */}
              <video 
                ref={videoRef} 
                className={`absolute inset-0 w-full h-full object-cover ${photo || !isCameraActive ? 'hidden' : 'block'}`} 
                playsInline 
                muted 
              />
              
              {/* Captured photo */}
              {photo && (
                <img src={photo} alt="Captured motor" className="absolute inset-0 w-full h-full object-cover" />
              )}
            </div>
            
            <div className="mt-5 relative z-10">
               <input 
                  type="text" 
                  placeholder="Notes (e.g., Plasma Dash, broken brush, Tridagger X...)" 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-yellow-500 transition-colors text-sm"
                />
            </div>
            
            <button
              onClick={handleSaveRecord}
              disabled={rpm === 0 && !photo}
              className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl font-black italic tracking-wider uppercase transition-all bg-gradient-to-r from-yellow-500 to-amber-600 text-slate-950 hover:from-yellow-400 hover:to-amber-500 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg relative z-10 transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Save className="w-5 h-5" /> Save Record
            </button>
          </section>
        </div>

        {/* History Section */}
        <section className="bg-slate-900 border-2 border-slate-800 rounded-2xl p-6 shadow-xl relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-800 pb-4 mb-6 gap-4">
            <h2 className="text-lg font-black italic text-white uppercase tracking-widest flex items-center gap-2">
              <Flag className="w-5 h-5 text-white" />
              Test History (测试记录)
            </h2>
            {records.length > 0 && (
              <div className="flex items-center gap-2">
                {showClearConfirm ? (
                  <>
                    <span className="text-xs text-slate-400 font-bold">Are you sure?</span>
                    <button 
                      onClick={() => {
                        setRecords([]);
                        setShowClearConfirm(false);
                      }}
                      className="text-xs font-bold text-white bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Yes, Clear
                    </button>
                    <button 
                      onClick={() => setShowClearConfirm(false)}
                      className="text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => setShowClearConfirm(true)}
                    className="text-xs font-bold text-red-400 hover:text-red-300 bg-red-400/10 hover:bg-red-400/20 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> CLEAR ALL
                  </button>
                )}
              </div>
            )}
          </div>
          {records.length > 0 ? (
            <div className="space-y-4">
              {records.map((record) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={record.id} 
                  className="flex flex-col sm:flex-row gap-5 p-5 rounded-xl bg-slate-950 border-l-4 border-l-blue-500 border-y border-r border-slate-800 shadow-md hover:border-l-red-500 transition-all duration-300 group"
                >
                  {record.photo ? (
                    <div className="w-full sm:w-28 h-28 shrink-0 rounded-lg overflow-hidden border-2 border-slate-800 bg-slate-900">
                      <img src={record.photo} alt="Record" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-full sm:w-28 h-28 shrink-0 rounded-lg border-2 border-slate-800 bg-slate-900 flex items-center justify-center text-slate-700">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                  
                  <div className="flex-grow flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">
                          {new Date(record.timestamp).toLocaleString()}
                        </div>
                        <div className="font-mono text-2xl text-white font-black italic group-hover:text-blue-400 transition-colors">
                          {record.rpm > 0 ? record.rpm.toLocaleString() : '---'} <span className="text-sm text-slate-500">RPM</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteRecord(record.id)}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors flex items-center gap-1"
                        title="Delete Record"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="text-xs font-bold hidden sm:inline">Delete</span>
                      </button>
                    </div>
                    
                    <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 text-sm text-slate-400 font-medium bg-slate-900/50 p-2 rounded-lg border border-slate-800/50">
                      <div><span className="text-slate-500 uppercase text-xs font-bold">Speed:</span> <span className="text-blue-400 font-bold">{record.speed} km/h</span></div>
                      <div><span className="text-slate-500 uppercase text-xs font-bold">Gear:</span> <span className="text-white font-bold">{record.gearRatio}:1</span></div>
                      <div><span className="text-slate-500 uppercase text-xs font-bold">Tire:</span> <span className="text-white font-bold">{record.tireDiameter}mm</span></div>
                    </div>
                    
                    {record.notes && (
                      <div className="mt-3 text-sm text-yellow-400/90 italic font-bold">
                        "{record.notes}"
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <CarFront className="w-16 h-16 mb-4 opacity-20" />
              <p className="font-bold italic text-lg">No test records yet.</p>
              <p className="text-sm mt-1">Start your engine! Let's & Go!!</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

