import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import './index.css';

import GrowxAutoLnForm from './Components/GrowxAutoLnForm';
import GrowxSsdiCpaCsNewForm from './Components/GrowxSsdiCpaCsNewForm';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/auto-ln" element={<GrowxAutoLnForm />} />
        <Route path="/ssdi-cpa-cs-new" element={<GrowxSsdiCpaCsNewForm />} />
      </Routes>
    </Router>
  );
}

export default App;
