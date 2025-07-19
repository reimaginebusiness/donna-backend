import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface TestingAccessProps {
  onAccess: () => void;
}

export default function TestingAccess({ onAccess }: TestingAccessProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple password for testing (you can change this)
    if (password === 'donna2025' || password === 'test123') {
      onAccess();
    } else {
      setError('Invalid access code');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 text-center">
        <h1 className="text-2xl font-bold mb-2">Donna App Testing</h1>
        <p className="text-slate-600 mb-6">Enter access code to begin testing</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            placeholder="Enter access code"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="text-center"
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit" className="w-full">
            Start Testing
          </Button>
        </form>
        
        <div className="mt-6 text-xs text-slate-500">
          <p>Test users: Contact Alfred for access code</p>
        </div>
      </Card>
    </div>
  );
}