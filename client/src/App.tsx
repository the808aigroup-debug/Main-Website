import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import OfferPage from "./pages/OfferPage";
import GeoPage from "./components/GeoPage";
import StructuredData from "./components/StructuredData";
import { BrandProvider } from "./brand/BrandProvider";
import { geoPageMap } from "./geo-pages";
import Blog from "./pages/Blog";
import BlogArticle from "./pages/BlogArticle";
import ServicePage, { ServicesIndex } from "./pages/ServicePage";
import BookPage, { ThanksPage } from "./pages/BookPage";
import ListingSample from "./pages/ListingSample";

function GeoRoute({ route }: { route: string }) {
  const page = geoPageMap[route];
  if (!page) return <NotFound />;
  return <GeoPage page={page} />;
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/services"} component={ServicesIndex} />
      <Route path={"/services/:slug"} component={ServicePage} />
      <Route path={"/book"} component={BookPage} />
      <Route path={"/thanks"} component={ThanksPage} />
      <Route path={"/listing-media/sample"} component={ListingSample} />
      <Route path={"/listing-media/sample-tour"} component={ListingSample} />
      <Route path={"/offers/:slug"} component={OfferPage} />
      <Route path={"/ai-receptionist"}>{() => <GeoRoute route="/ai-receptionist" />}</Route>
      <Route path={"/ai-automation"}>{() => <GeoRoute route="/ai-automation" />}</Route>
      <Route path={"/geo-ai-ranking"}>{() => <GeoRoute route="/geo-ai-ranking" />}</Route>
      <Route path={"/app-development"}>{() => <GeoRoute route="/app-development" />}</Route>
      <Route path={"/funnel-website-design"}>{() => <GeoRoute route="/funnel-website-design" />}</Route>
      <Route path={"/lead-generation"}>{() => <GeoRoute route="/lead-generation" />}</Route>
      <Route path={"/seo-local-search"}>{() => <GeoRoute route="/seo-local-search" />}</Route>
      <Route path={"/youtube-content-strategy"}>{() => <GeoRoute route="/youtube-content-strategy" />}</Route>
      <Route path={"/hawaii-ai-faq"}>{() => <GeoRoute route="/hawaii-ai-faq" />}</Route>
      <Route path={"/ai-for-hawaii-restaurants"}>{() => <GeoRoute route="/ai-for-hawaii-restaurants" />}</Route>
      <Route path={"/ai-for-hawaii-law-firms"}>{() => <GeoRoute route="/ai-for-hawaii-law-firms" />}</Route>
      <Route path={"/ai-for-hawaii-contractors"}>{() => <GeoRoute route="/ai-for-hawaii-contractors" />}</Route>
      <Route path={"/ai-for-hawaii-real-estate"}>{() => <GeoRoute route="/ai-for-hawaii-real-estate" />}</Route>
      <Route path={"/ai-for-hawaii-tourism"}>{() => <GeoRoute route="/ai-for-hawaii-tourism" />}</Route>
      <Route path={"/ai-receptionist-challenge"}>{() => <GeoRoute route="/ai-receptionist-challenge" />}</Route>
      <Route path={"/blog"} component={Blog} />
      <Route path={"/blog/:slug"} component={BlogArticle} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <BrandProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
            <StructuredData />
          </TooltipProvider>
        </BrandProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
