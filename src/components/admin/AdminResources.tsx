import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Code, Wrench, ExternalLink } from 'lucide-react';

export default function AdminResources() {
    const [resources, setResources] = useState<{ tools: any[], servers: any[] }>({ tools: [], servers: [] });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/admin/resources')
            .then(res => res.json())
            .then(data => {
                setResources(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    if (loading) return <div>Loading resources...</div>;

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 mb-4">MCP Servers ({resources.servers.length})</h2>
                <div className="space-y-4">
                    {resources.servers.map(server => (
                        <ResourceCard key={server._id} item={server} type="mcp" />
                    ))}
                </div>
            </div>
            
            <div>
                <h2 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 mb-4">AI Tools ({resources.tools.length})</h2>
                <div className="space-y-4">
                    {resources.tools.map(tool => (
                        <ResourceCard key={tool._id} item={tool} type="tool" />
                    ))}
                </div>
            </div>
        </div>
    );
}

function ResourceCard({ item, type }: { item: any, type: 'mcp' | 'tool' }) {
    return (
        <Card>
            <CardContent className="p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <Badge variant={type === 'mcp' ? 'default' : 'secondary'} className="flex items-center gap-1 w-fit">
                            {type === 'mcp' ? <Code className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                            {type === 'mcp' ? 'MCP' : 'Tool'}
                        </Badge>
                        <h3 className="font-bold text-zinc-950 dark:text-zinc-50">{item.name}</h3>
                    </div>
                    <p className="line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">{item.description}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="rounded-md p-1.5 text-amber-700 transition-colors hover:bg-amber-50 hover:text-amber-800 dark:text-amber-300 dark:hover:bg-amber-400/10 dark:hover:text-amber-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500">
                        <ExternalLink className="h-4 w-4" />
                    </a>
                    {/* Add Edit/Delete buttons here later */}
                </div>
            </CardContent>
        </Card>
    );
}
