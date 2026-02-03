// Dummy Services to simulate backend functionality

export const dummyServices = {
    startRecording: async () => {
        console.log("🎤 Services: Recording started...");
        return true;
    },

    stopRecording: async () => {
        console.log("🛑 Services: Recording stopped.");
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 1000));
        return "Hello Jarvis, can you draft an email to the team about the project update?";
    },

    enrichWithAI: async (text: string) => {
        console.log("🧠 Services: Processing text with AI...", text);
        await new Promise(resolve => setTimeout(resolve, 2000)); // Fake delay
        return {
            category: 'email',
            content: `Subject: Project Update - Antigravity UI\n\nHi Team,\n\nI wanted to share that the new UI implementation is progressing well. The avatar animations are looking great.\n\nBest,\nJarvis`
        };
    },

    saveConversation: async (data: any) => {
        console.log("💾 Services: Saving data...", data);
        await new Promise(resolve => setTimeout(resolve, 500));
        return true;
    },

    searchConversations: async (query: string) => {
        console.log("🔍 Services: Searching for...", query);
        return [
            { id: 1, title: 'Project Update', date: '2 mins ago' },
            { id: 2, title: 'Meeting Notes', date: '1 hour ago' },
        ]
    }
};
