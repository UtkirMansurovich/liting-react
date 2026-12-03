import React, {lazy, Suspense, useContext} from 'react';
import {useA11yAttributes} from "./ui/useA11yAttributes";
import Home from './Pages/Home';
import { BrowserRouter as Router, Route, Routes} from "react-router-dom";
import Page from "./Pages/Page";
import BlogPages from "./Pages/BlogPages";
import {AppContext} from "./context";
import SearchPage from './Pages/SearchPage';
import QuizPage from "./Pages/QuizPage";
import NotFound from "./Pages/NotFound";

// Dizayn tizimi namunalari sahifasi (/ui) — faqat dev serverda; production bundle'ga kirmaydi.
const UiKit = import.meta.env.DEV ? lazy(() => import("./Pages/UiKit")) : null;

function App() {
    const {selectContrast, selectFontSmall, selectFontBig} = useContext(AppContext);
    useA11yAttributes({selectContrast, selectFontSmall, selectFontBig});
    // if(slider && slider.length > 0) {
        return (
          <div className={!selectContrast ? "all-contrast all-fontSize" : "all-fontSize"}>
            <Router>
              <Routes>
                <Route exact path='/' element={<Home/>}/>
                <Route exact path='/page/:catId' element={<Page/>}/>
                <Route exact path='/blogs/:catId' element={<BlogPages/>}/>
                <Route exact path='/blogs/:catId/:blogId' element={<Page/>}/>
                <Route exact path='/search' element={<SearchPage/>}/>

                  <Route exact path='/quiz' element={<QuizPage/>}/>
                {UiKit && (
                    <Route path='/ui' element={<Suspense fallback={null}><UiKit/></Suspense>}/>
                )}
                <Route path='*' element={<NotFound/>}/>
              </Routes>
            </Router>
          </div>
        );
    // } else {
    //     return (
    //         <Preloader/>
    //     )
    // }
}

export default App;