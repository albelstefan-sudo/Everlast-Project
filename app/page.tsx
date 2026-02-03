import Header from '@/components/Header/Header';
import Sidebar from '@/components/Sidebar/Sidebar';
import AvatarSection from '@/components/Avatar/AvatarSection';
import OutputPanel from '@/components/Output/OutputPanel';
import ContextBar from '@/components/Context/ContextBar';

export default function Home() {
    return (
        <main className="flex flex-col h-screen w-screen overflow-hidden bg-gradient-to-br from-[#0a0a0f] to-[#050510]">
            <Header />

            <div className="flex flex-1 min-h-0">
                {/* Sidebar (Left) */}
                <Sidebar />

                {/* Main Content (Right) */}
                <div className="flex-1 flex flex-col relative">

                    {/* Context Bar - zeigt Datum, Ort, Wetter */}
                    <div className="border-b border-white/5 bg-black/20">
                        <ContextBar />
                    </div>

                    {/* Top: Avatar + Button Section - KOMPAKT */}
                    <div className="py-3 border-b border-white/5">
                        <AvatarSection />
                    </div>

                    {/* Bottom: Output - MAXIMIERT */}
                    <div className="flex-1 flex flex-col min-h-0">
                        <OutputPanel />
                    </div>

                </div>
            </div>
        </main>
    );
}
