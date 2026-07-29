import { AppHeader } from "@/components/app-header";
import { AssistantChat } from "@/components/assistant-chat";

export default function AssistantPage() {
  // h-dvh + min-h-0 so the conversation scrolls internally and the composer
  // stays pinned, instead of the whole page growing and pushing it off-screen.
  return (
    <div className="flex h-dvh flex-col">
      <AppHeader />
      <div className="mx-auto flex w-full min-h-0 max-w-3xl flex-1 flex-col gap-4 px-6 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-serif text-2xl leading-tight font-normal tracking-tight">
            Assistant
          </h1>
          <p className="text-sm text-muted-foreground">
            Search what&apos;s been handed in, or file a report by describing it.
          </p>
        </div>
        <AssistantChat />
      </div>
    </div>
  );
}
