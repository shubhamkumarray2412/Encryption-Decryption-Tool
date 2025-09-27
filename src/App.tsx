import React, { useState } from 'react';
import { Shield, Lock, Unlock, Key, Upload, Download, AlertCircle, CheckCircle } from 'lucide-react';
import FileUpload from './components/FileUpload';
import EncryptionPanel from './components/EncryptionPanel';
import DecryptionPanel from './components/DecryptionPanel';
import KeyManager from './components/KeyManager';

interface EncryptedFile {
  name: string;
  data: ArrayBuffer;
  iv: Uint8Array;
  timestamp: number;
}

function App() {
  const [currentView, setCurrentView] = useState<'encrypt' | 'decrypt' | 'keys'>('encrypt');
  const [encryptionKey, setEncryptionKey] = useState<CryptoKey | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [encryptedFile, setEncryptedFile] = useState<EncryptedFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showMessage = (type: 'success' | 'error' | 'info', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setEncryptedFile(null);
    showMessage('info', `Selected file: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);
  };

  const handleEncrypt = async (file: File, key: CryptoKey) => {
    setIsProcessing(true);
    try {
      const fileBuffer = await file.arrayBuffer();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      
      const encryptedBuffer = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        fileBuffer
      );

      const encrypted: EncryptedFile = {
        name: file.name,
        data: encryptedBuffer,
        iv,
        timestamp: Date.now()
      };

      setEncryptedFile(encrypted);
      showMessage('success', 'File encrypted successfully with AES-256-GCM');
    } catch (error) {
      showMessage('error', 'Encryption failed. Please check your key and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecrypt = async (encryptedData: EncryptedFile, key: CryptoKey) => {
    setIsProcessing(true);
    try {
      const decryptedBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: encryptedData.iv },
        key,
        encryptedData.data
      );

      const blob = new Blob([decryptedBuffer]);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = encryptedData.name;
      link.click();
      URL.revokeObjectURL(url);

      showMessage('success', 'File decrypted and downloaded successfully');
    } catch (error) {
      showMessage('error', 'Decryption failed. Invalid key or corrupted data.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadEncryptedFile = () => {
    if (!encryptedFile) return;

    const dataToExport = {
      name: encryptedFile.name,
      data: Array.from(new Uint8Array(encryptedFile.data)),
      iv: Array.from(encryptedFile.iv),
      timestamp: encryptedFile.timestamp
    };

    const blob = new Blob([JSON.stringify(dataToExport)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${encryptedFile.name}.encrypted`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-800">
      {/* Header */}
      <header className="bg-slate-800/90 backdrop-blur-sm border-b border-slate-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="w-8 h-8 text-blue-400" />
              <h1 className="text-2xl font-bold text-white">SecureVault</h1>
              <span className="px-2 py-1 text-xs bg-blue-600 text-white rounded">AES-256</span>
            </div>
            <nav className="flex space-x-1">
              {[
                { id: 'encrypt', label: 'Encrypt', icon: Lock },
                { id: 'decrypt', label: 'Decrypt', icon: Unlock },
                { id: 'keys', label: 'Keys', icon: Key }
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setCurrentView(id as any)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                    currentView === id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Message Bar */}
      {message && (
        <div className={`px-6 py-3 ${
          message.type === 'success' ? 'bg-green-600/20 text-green-300 border-b border-green-600/30' :
          message.type === 'error' ? 'bg-red-600/20 text-red-300 border-b border-red-600/30' :
          'bg-blue-600/20 text-blue-300 border-b border-blue-600/30'
        }`}>
          <div className="container mx-auto flex items-center space-x-2">
            {message.type === 'success' && <CheckCircle className="w-4 h-4" />}
            {message.type === 'error' && <AlertCircle className="w-4 h-4" />}
            {message.type === 'info' && <AlertCircle className="w-4 h-4" />}
            <span className="text-sm">{message.text}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* File Upload Section */}
          <div className="lg:col-span-1">
            <FileUpload
              onFileSelect={handleFileSelect}
              selectedFile={selectedFile}
              isProcessing={isProcessing}
            />
            
            {encryptedFile && (
              <div className="mt-6 p-6 bg-slate-800 rounded-xl border border-slate-700">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                  <Download className="w-5 h-5 mr-2 text-green-400" />
                  Encrypted File Ready
                </h3>
                <div className="space-y-3">
                  <div className="text-sm text-slate-300">
                    <p><span className="text-slate-400">Original:</span> {encryptedFile.name}</p>
                    <p><span className="text-slate-400">Size:</span> {(encryptedFile.data.byteLength / 1024).toFixed(2)} KB</p>
                    <p><span className="text-slate-400">Encrypted:</span> {new Date(encryptedFile.timestamp).toLocaleString()}</p>
                  </div>
                  <button
                    onClick={downloadEncryptedFile}
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Encrypted File</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Main Panel */}
          <div className="lg:col-span-2">
            {currentView === 'encrypt' && (
              <EncryptionPanel
                selectedFile={selectedFile}
                encryptionKey={encryptionKey}
                isProcessing={isProcessing}
                onEncrypt={handleEncrypt}
                onShowMessage={showMessage}
              />
            )}
            
            {currentView === 'decrypt' && (
              <DecryptionPanel
                encryptionKey={encryptionKey}
                isProcessing={isProcessing}
                onDecrypt={handleDecrypt}
                onShowMessage={showMessage}
              />
            )}
            
            {currentView === 'keys' && (
              <KeyManager
                currentKey={encryptionKey}
                onKeyChange={setEncryptionKey}
                onShowMessage={showMessage}
              />
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-800 border-t border-slate-700 py-6 mt-12">
        <div className="container mx-auto px-6 text-center text-slate-400">
          <p className="text-sm">
            SecureVault - Military-grade file encryption using AES-256-GCM algorithm
          </p>
          <p className="text-xs mt-1">
            All encryption operations are performed locally in your browser for maximum security
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;