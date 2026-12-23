import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Users, FileText, Code, Wrench } from 'lucide-react';

interface Stats {
  users: number;
  submissions: number;
  tools: number;
  servers: number;
  recentSubmissions: any[];
}

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  // Todo: Fetch actual stats
  useEffect(() => {
    async function fetchStats() {
        try {
            const res = await fetch('/api/admin/stats');
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (error) {
            console.error('Failed to fetch stats', error);
        } finally {
            setLoading(false);
        }
    }
    
    fetchStats();
  }, []);

  if (loading) return <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400" role="status">Loading stats...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Dashboard Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          title="Total Users" 
          value={stats?.users || 0} 
          icon={Users} 
          color="amber" 
        />
        <StatsCard 
          title="Pending Submissions" 
          value={stats?.submissions || 0} 
          icon={FileText} 
          color="zinc" 
        />
        <StatsCard 
          title="Active Tools" 
          value={stats?.tools || 0} 
          icon={Wrench} 
          color="amber" 
        />
        <StatsCard 
          title="MCP Servers" 
          value={stats?.servers || 0} 
          icon={Code} 
          color="zinc" 
        />
      </div>

      {/* Recent Activity or Charts could go here */}
    </div>
  );
}

function StatsCard({ title, value, icon: Icon, color }: any) {
    const colorClasses: any = {
        amber: "bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)]",
        zinc: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200",
    };

    return (
        <Card>
            <CardContent className="p-6 flex items-center justify-between">
                <div>
                    <p className="pixel-label mb-1 text-[11px] font-black text-zinc-500 dark:text-zinc-400">{title}</p>
                    <h3 className="text-3xl font-black tabular-nums text-zinc-950 dark:text-zinc-50">{value}</h3>
                </div>
                <div className={`rounded-lg p-3 ${colorClasses[color]}`}>
                    <Icon className="h-6 w-6" />
                </div>
            </CardContent>
        </Card>
    );
}
