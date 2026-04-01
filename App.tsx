import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import { 
  Upload, 
  BarChart3, 
  Map as MapIcon, 
  Calendar, 
  FileText, 
  AlertCircle,
  TrendingUp,
  MapPin,
  Filter,
  X,
  ChevronRight,
  LayoutDashboard,
  Users,
  Activity,
  Globe
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { TrafficViolation, DashboardData } from './types';

// Fix Leaflet icon issue
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const NEON_COLORS = ['#a855f7', '#ec4899', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function App() {
  const [data, setData] = useState<TrafficViolation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'spatial' | 'temporal'>('overview');
  const [filters, setFilters] = useState({
    province: 'All',
    violation: 'All'
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedData = results.data as TrafficViolation[];
        if (parsedData.length === 0) {
          setError("El archivo está vacío o no tiene el formato correcto.");
          setLoading(false);
          return;
        }
        setData(parsedData);
        setLoading(false);
      },
      error: (err) => {
        setError("Error al procesar el archivo CSV: " + err.message);
        setLoading(false);
      }
    });
  };

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchProvince = filters.province === 'All' || item.PROVINCIA === filters.province;
      const matchViolation = filters.violation === 'All' || item.D_INFRACCION === filters.violation;
      return matchProvince && matchViolation;
    });
  }, [data, filters]);

  const stats = useMemo(() => {
    if (filteredData.length === 0) return null;

    const provinceMap: Record<string, number> = {};
    const districtMap: Record<string, number> = {};
    const violationMap: Record<string, number> = {};
    const dateMap: Record<string, number> = {};
    const locations: DashboardData['locations'] = [];

    filteredData.forEach(item => {
      provinceMap[item.PROVINCIA] = (provinceMap[item.PROVINCIA] || 0) + 1;
      districtMap[item.DISTRITO] = (districtMap[item.DISTRITO] || 0) + 1;
      violationMap[item.D_INFRACCION] = (violationMap[item.D_INFRACCION] || 0) + 1;
      
      const dateStr = item.FECHA;
      if (dateStr) {
        dateMap[dateStr] = (dateMap[dateStr] || 0) + 1;
      }

      const lat = parseFloat(item.LATITUD);
      const lng = parseFloat(item.LONGITUD);
      if (!isNaN(lat) && !isNaN(lng)) {
        locations.push({
          lat,
          lng,
          description: item.D_INFRACCION,
          acta: item.ACTA
        });
      }
    });

    return {
      total: filteredData.length,
      byProvince: Object.entries(provinceMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      byDistrict: Object.entries(districtMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      byViolation: Object.entries(violationMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      byDate: Object.entries(dateMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      locations: locations.slice(0, 1000)
    };
  }, [filteredData]);

  const provinces = useMemo(() => {
    const set = new Set(data.map(item => item.PROVINCIA));
    return ['All', ...Array.from(set)].sort();
  }, [data]);

  const violations = useMemo(() => {
    const set = new Set(data.map(item => item.D_INFRACCION));
    return ['All', ...Array.from(set)].sort();
  }, [data]);

  if (data.length === 0) {
    return (
      <div className="min-h-screen bg-[#0f011d] flex flex-col items-center justify-center p-6 font-sans overflow-hidden relative">
        {/* Background Glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-600/20 blur-[120px] rounded-full" />

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full glass-card p-12 text-center relative z-10"
        >
          <div className="w-24 h-24 bg-purple-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-purple-500/30">
            <Upload className="w-12 h-12 text-purple-400" />
          </div>
          <h1 className="text-5xl font-black text-white mb-4 tracking-tighter">
            TRAFFIC <span className="text-purple-500">DASHBOARD</span>
          </h1>
          <p className="text-gray-400 text-lg mb-10 font-medium">
            Analiza y monitorea las infracciones de tránsito en la región San Martín.
          </p>
          
          <label className="relative group cursor-pointer inline-block">
            <input 
              type="file" 
              accept=".csv" 
              onChange={handleFileUpload} 
              className="hidden" 
            />
            <div className="bg-purple-600 hover:bg-purple-500 text-white px-12 py-5 rounded-2xl font-bold text-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.4)] flex items-center gap-3 active:scale-95">
              <Upload className="w-6 h-6" />
              Subir Archivo CSV
            </div>
          </label>

          {loading && (
            <div className="mt-8 flex items-center justify-center gap-3 text-purple-400 font-bold">
              <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
              PROCESANDO...
            </div>
          )}

          {error && (
            <div className="mt-8 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 flex items-center gap-3 justify-center">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f011d] text-white font-sans flex flex-col overflow-hidden">
      {/* Header */}
      <header className="px-8 py-6 flex items-center justify-between relative z-20">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 glass-card flex items-center justify-center border-purple-500/40">
            <LayoutDashboard className="text-purple-400 w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tighter leading-none">TRAFFIC DASHBOARD</h1>
            <p className="text-[10px] text-purple-400 font-bold uppercase tracking-[0.2em] mt-1">San Martín Region • Monitoring System</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 text-xs font-bold text-gray-400 uppercase tracking-widest">
            <span>Filter by:</span>
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
              <button 
                onClick={() => setActiveTab('overview')}
                className={cn(
                  "px-4 py-2 rounded-lg transition-all",
                  activeTab === 'overview' ? "bg-purple-600 text-white shadow-lg" : "hover:text-white"
                )}
              >
                General
              </button>
              <button 
                onClick={() => setActiveTab('spatial')}
                className={cn(
                  "px-4 py-2 rounded-lg transition-all",
                  activeTab === 'spatial' ? "bg-purple-600 text-white shadow-lg" : "hover:text-white"
                )}
              >
                Map
              </button>
              <button 
                onClick={() => setActiveTab('temporal')}
                className={cn(
                  "px-4 py-2 rounded-lg transition-all",
                  activeTab === 'temporal' ? "bg-purple-600 text-white shadow-lg" : "hover:text-white"
                )}
              >
                Temporal
              </button>
            </div>
          </div>

          <button 
            onClick={() => setData([])}
            className="w-10 h-10 glass-card flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/40 transition-all"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </header>

      <main className="flex-1 px-8 pb-8 overflow-y-auto relative z-10">
        {/* Filters Bar */}
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <div className="glass-card px-4 py-2 flex items-center gap-3 border-white/5">
            <Globe className="w-4 h-4 text-purple-400" />
            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Provincia</span>
            <select 
              value={filters.province}
              onChange={(e) => setFilters(f => ({ ...f, province: e.target.value }))}
              className="text-xs bg-transparent border-none focus:ring-0 font-bold text-white cursor-pointer outline-none"
            >
              {provinces.map(p => <option key={p} value={p} className="bg-[#1a0b2e]">{p}</option>)}
            </select>
          </div>

          <div className="glass-card px-4 py-2 flex items-center gap-3 border-white/5">
            <AlertCircle className="w-4 h-4 text-pink-400" />
            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Infracción</span>
            <select 
              value={filters.violation}
              onChange={(e) => setFilters(f => ({ ...f, violation: e.target.value }))}
              className="text-xs bg-transparent border-none focus:ring-0 font-bold text-white cursor-pointer outline-none max-w-[200px]"
            >
              {violations.map(v => <option key={v} value={v} className="bg-[#1a0b2e]">{v}</option>)}
            </select>
          </div>

          <div className="ml-auto glass-card px-4 py-2 border-white/5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Records: <span className="text-white">{filteredData.length}</span> / <span className="text-purple-400">{data.length}</span>
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div 
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-12 gap-6"
            >
              {/* Left Column: Stats */}
              <div className="col-span-12 lg:col-span-3 space-y-6">
                <StatWidget 
                  title="Total Infracciones" 
                  value={stats?.total || 0} 
                  icon={<FileText className="w-5 h-5" />}
                  color="purple"
                />
                <StatWidget 
                  title="Provincias" 
                  value={stats?.byProvince.length || 0} 
                  icon={<MapPin className="w-5 h-5" />}
                  color="pink"
                />
                <StatWidget 
                  title="Distritos" 
                  value={stats?.byDistrict.length || 0} 
                  icon={<Globe className="w-5 h-5" />}
                  color="blue"
                />
                
                <div className="glass-card p-6 border-white/5">
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] mb-4">Skills Breakdown</h3>
                  <div className="space-y-4">
                    {stats?.byViolation.slice(0, 4).map((v, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Activity className="w-3 h-3 text-purple-400" />
                          <span className="text-[11px] font-bold text-gray-300 truncate max-w-[120px]">{v.name}</span>
                        </div>
                        <span className="text-xs font-black text-white">{v.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Middle Column: Main Charts */}
              <div className="col-span-12 lg:col-span-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="glass-card p-6 flex flex-col items-center justify-center text-center">
                    <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4">Top Province</h3>
                    <div className="relative w-32 h-32 flex items-center justify-center">
                      <div className="absolute inset-0 border-4 border-purple-500/20 rounded-full" />
                      <div className="absolute inset-0 border-4 border-purple-500 rounded-full border-t-transparent rotate-45" />
                      <div>
                        <p className="text-2xl font-black text-white">{stats?.byProvince[0]?.count || 0}</p>
                        <p className="text-[9px] font-bold text-purple-400 uppercase">{stats?.byProvince[0]?.name || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="glass-card p-6 flex flex-col items-center justify-center text-center">
                    <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4">Active Districts</h3>
                    <div className="flex items-center gap-4">
                      <Users className="w-12 h-12 text-pink-500/40" />
                      <div className="text-left">
                        <p className="text-3xl font-black text-white">{stats?.byDistrict.length || 0}</p>
                        <p className="text-[9px] font-bold text-pink-400 uppercase">Total Areas</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-card p-8 min-h-[350px]">
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] mb-8">Infracciones por Provincia</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={stats?.byProvince}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#6b7280', fontWeight: 700 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#6b7280', fontWeight: 700 }} />
                      <Tooltip 
                        contentStyle={{ background: '#1a0b2e', borderRadius: '12px', border: '1px solid rgba(168,85,247,0.3)', color: '#fff' }}
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      />
                      <Bar dataKey="count" fill="url(#purpleGradient)" radius={[4, 4, 0, 0]} />
                      <defs>
                        <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="100%" stopColor="#6366f1" />
                        </linearGradient>
                      </defs>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Right Column: Distribution */}
              <div className="col-span-12 lg:col-span-3 space-y-6">
                <div className="glass-card p-6">
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] mb-6">Violation Rating</h3>
                  <div className="flex items-center gap-4 mb-6">
                    <p className="text-5xl font-black text-white">{(stats?.total ? (stats.total / 100).toFixed(1) : 0)}</p>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Average Density</p>
                      <div className="flex gap-1 mt-1">
                        {[1,2,3,4,5].map(i => <div key={i} className={cn("w-2 h-2 rounded-full", i < 4 ? "bg-purple-500" : "bg-white/10")} />)}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {stats?.byProvince.slice(0, 5).map((p, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                          <span className="text-gray-400">{p.name}</span>
                          <span className="text-white">{Math.round((p.count / (stats?.total || 1)) * 100)}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-purple-500" 
                            style={{ width: `${(p.count / (stats?.total || 1)) * 100}%` }} 
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card p-6">
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] mb-6">Type Distribution</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={stats?.byViolation}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={5}
                        dataKey="count"
                      >
                        {stats?.byViolation.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={NEON_COLORS[index % NEON_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ background: '#1a0b2e', borderRadius: '12px', border: '1px solid rgba(168,85,247,0.3)', color: '#fff' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'spatial' && (
            <motion.div 
              key="spatial"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="h-[calc(100vh-250px)] glass-card overflow-hidden p-2"
            >
              <MapContainer 
                center={[-6.48, -76.37]} 
                zoom={8} 
                className="w-full h-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {stats?.locations.map((loc, i) => (
                  <Marker key={i} position={[loc.lat, loc.lng]}>
                    <Popup>
                      <div className="p-2 bg-[#1a0b2e] text-white rounded-lg border border-purple-500/30">
                        <p className="font-black text-purple-400 text-xs mb-1 uppercase">Acta: {loc.acta}</p>
                        <p className="text-[10px] font-bold text-gray-300 leading-tight">{loc.description}</p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </motion.div>
          )}

          {activeTab === 'temporal' && (
            <motion.div 
              key="temporal"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="glass-card p-8">
                <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] mb-8">Temporal Trend Analysis</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={stats?.byDate}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: '#6b7280', fontWeight: 700 }}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#6b7280', fontWeight: 700 }} />
                    <Tooltip 
                      contentStyle={{ background: '#1a0b2e', borderRadius: '12px', border: '1px solid rgba(168,85,247,0.3)', color: '#fff' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      stroke="#a855f7" 
                      strokeWidth={4} 
                      dot={{ r: 4, fill: '#a855f7', strokeWidth: 2, stroke: '#0f011d' }}
                      activeDot={{ r: 8, fill: '#ec4899', strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-6">
                  <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4">Peak Activity</h3>
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-black text-white">
                      {stats?.byDate.length ? stats.byDate.reduce((max, curr) => curr.count > max.count ? curr : max).date : 'N/A'}
                    </p>
                    <Calendar className="text-purple-500 w-6 h-6" />
                  </div>
                </div>
                
                <div className="glass-card p-6">
                  <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4">Daily Average</h3>
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-black text-white">
                      {stats?.byDate.length ? (stats.total / stats.byDate.length).toFixed(1) : 0}
                    </p>
                    <TrendingUp className="text-pink-500 w-6 h-6" />
                  </div>
                </div>

                <div className="glass-card p-6">
                  <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4">Data Span</h3>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-black text-white uppercase">
                      {stats?.byDate.length ? `${stats.byDate[0].date} — ${stats.byDate[stats.byDate.length - 1].date}` : 'N/A'}
                    </p>
                    <Activity className="text-blue-500 w-6 h-6" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function StatWidget({ title, value, icon, color }: { title: string; value: number | string; icon: React.ReactNode; color: 'purple' | 'pink' | 'blue' }) {
  const colors = {
    purple: 'text-purple-400 border-purple-500/20',
    pink: 'text-pink-400 border-pink-500/20',
    blue: 'text-blue-400 border-blue-500/20',
  };

  return (
    <div className={cn("glass-card p-6 border-l-4", colors[color])}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">{title}</span>
        <div className="opacity-40">{icon}</div>
      </div>
      <h3 className="text-3xl font-black text-white tracking-tighter">{value}</h3>
    </div>
  );
}
