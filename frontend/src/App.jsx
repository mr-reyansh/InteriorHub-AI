import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Designers from './pages/Designers';
import Consultation from './pages/Consultation';
import DesignerDetail from './pages/DesignerDetail';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Gallery from './pages/Gallery';
import Chat from './pages/Chat';
import Products from './pages/Products';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import AIStyleMatch from './pages/AIStyleMatch';
import DesignerDashboard from './pages/DesignerDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background font-sans antialiased text-foreground">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/designers" element={<Designers />} />
          <Route path="/consultation" element={<Consultation />} />
          <Route path="/designers/:id" element={<DesignerDetail />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/products" element={<Products />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/ai-style-match" element={<AIStyleMatch />} />
          <Route path="/designer-dashboard" element={<DesignerDashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
