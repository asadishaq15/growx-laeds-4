import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import './index.css';

import GrowxAutoLnForm from './Components/GrowxAutoLnForm';
import GrowxSsdiCpaBreCallTransfersForm from './Components/GrowxSsdiCpaBreCallTransfersForm';
import GrowxSsdiCpaCsNewForm from './Components/GrowxSsdiCpaCsNewForm';
import GrowxSsdiCpaEmForm from './Components/GrowxSsdiCpaEmForm';
import GrowxSsdiCpaRaForm from './Components/GrowxSsdiCpaRaForm';
import GrowxSsdiCplPyRtbForm from './Components/GrowxSsdiCplPyRtbForm';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/auto-ln" element={<GrowxAutoLnForm />} />
        <Route path="/ssdi-cpa-cs-new" element={<GrowxSsdiCpaCsNewForm />} />
        <Route path="/ssdi-cpl-py-rtb" element={<GrowxSsdiCplPyRtbForm />} />
        <Route path="/ssdi-cpa-bre" element={<GrowxSsdiCpaBreCallTransfersForm />} />
        <Route path="/ssdi-cpa-ra" element={<GrowxSsdiCpaRaForm />} />
        <Route path="/ssdi-cpa-em" element={<GrowxSsdiCpaEmForm />} />
      </Routes>
    </Router>
  );
}

export default App;
