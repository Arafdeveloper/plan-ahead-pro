const Index = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to Adliq — your ad performance command center.</p>
      </div>

      {/* Placeholder metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {["Today's Spend", "ROAS", "Revenue", "Profit"].map((label) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-bold">—</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6 text-center text-muted-foreground">
        Charts and insights will appear here once data is connected.
      </div>
    </div>
  );
};

export default Index;
