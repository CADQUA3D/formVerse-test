import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import Dashboard from "@/components/discover/Dashboard";

const Discover = () => {
  {
    /*}
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="container py-8 flex-grow pt-24">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-0">
                  <div className="aspect-square bg-muted rounded-t-lg"></div>
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

*/
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0D] relative">
      <div
        className="absolute top-0 left-0 h-full w-full"
        style={{
          backgroundImage: `
        radial-gradient(circle at 50% -800px, #002d6e, #002d6e, #000000, #000000, #000000, #000000)
      `,
          opacity: 0.8,
        }}
      ></div>
      <Navbar />
      <Dashboard />
      <Footer />
    </div>
  );
};

export default Discover;
