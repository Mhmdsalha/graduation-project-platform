import React, { useState, useRef, useEffect } from 'react';
import NotificationPopup from './NotificationPopup';

const FilesSection = ({ projectId, teamMembers }) => {
  const [files, setFiles] = useState([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [fileToDelete, setFileToDelete] = useState(null);
  const [notification, setNotification] = useState({ isVisible: false, type: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadingFileName, setUploadingFileName] = useState('');
  const [loadingDots, setLoadingDots] = useState('');
  const uploadXhrRef = useRef(null);
  const fileInputRef = useRef(null);

  const [sortBy, setSortBy] = useState(() => localStorage.getItem(`files_sortBy_${projectId}`) || 'date');
  const [sortOrder, setSortOrder] = useState(() => localStorage.getItem(`files_sortOrder_${projectId}`) || 'desc');
  const [userFilter, setUserFilter] = useState(() => localStorage.getItem(`files_userFilter_${projectId}`) || 'All');

  const API_BASE_URL = 'http://localhost:5000/api';

  useEffect((  ) => {
    if (projectId) {
      localStorage.setItem(`files_sortBy_${projectId}`, sortBy);
    }
  }, [sortBy, projectId]);

  useEffect(() => {
    if (projectId) {
      localStorage.setItem(`files_sortOrder_${projectId}`, sortOrder);
    }
  }, [sortOrder, projectId]);

  useEffect(() => {
    if (projectId) {
      localStorage.setItem(`files_userFilter_${projectId}`, userFilter);
    }
  }, [userFilter, projectId]);

  useEffect(() => {
    let interval;
    if (uploading) {
      interval = setInterval(() => {
        setLoadingDots(dots => (dots.length >= 3 ? '' : dots + '.'));
      }, 400);
    } else {
      setLoadingDots('');
    }
    return () => clearInterval(interval);
  }, [uploading]);

  const getToken = () => localStorage.getItem('token');

  const fetchFiles = async () => {
    const token = getToken();
    if (!token || !projectId) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/files/list`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setFiles(data.data || []);
    } catch (error) {
      console.error('Error fetching files:', error);
      setNotification({ isVisible: true, type: 'error', message: 'Failed to fetch files. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
        fetchFiles();
    }
  }, [projectId]);

  const filteredFiles = (files || []).filter(file => {
    if (userFilter === 'All') {
      return true;
    }
    return file.uploadedBy?._id === userFilter;
  });

  const sortedFiles = [...filteredFiles].sort((a, b) => {
    if (sortBy === 'alphabetical') {
      const comparison = a.fileName.localeCompare(b.fileName);
      return sortOrder === 'asc' ? comparison : -comparison;
    } else {
      const dateA = new Date(a.createdAt || a.uploadedAt || a.uploadDate);
      const dateB = new Date(b.createdAt || b.uploadedAt || b.uploadDate);
      return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    }
  });

  const handleFileUpload = async (event) => {
    const selectedFiles = Array.from(event.target.files);
    const token = getToken();
    if (!token || !projectId || selectedFiles.length === 0) {
      alert('Authentication token, Project ID, or file missing.');
      return;
    }

    const file = selectedFiles[0];
    setUploadingFileName(file.name);
    setUploading(true);

    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    uploadXhrRef.current = xhr;

    xhr.open('POST', `${API_BASE_URL}/projects/${projectId}/files/upload`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.onload = () => {
      setUploading(false);
      setUploadingFileName('');
      if (xhr.status >= 200 && xhr.status < 300) {
        fetchFiles();
        setNotification({ isVisible: true, type: 'success', message: `File '${file.name}' uploaded successfully!` });
      } else {
        setNotification({ isVisible: true, type: 'error', message: `Failed to upload '${file.name}'.` });
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setUploadingFileName('');
      setNotification({ isVisible: true, type: 'error', message: `Network error during upload of '${file.name}'.` });
    };

    xhr.onabort = () => {
      setUploading(false);
      setUploadingFileName('');
      setNotification({ isVisible: true, type: 'info', message: `Upload of '${file.name}' cancelled.` });
    };

    xhr.send(formData);
    event.target.value = '';
  };

  const handleCancelUpload = () => {
    if (uploadXhrRef.current) {
      uploadXhrRef.current.abort();
    }
  };

  const handleDownload = async (fileId, fileName) => {
    const token = getToken();
    if (!token || !projectId || !fileId) {
      alert('Authentication token, Project ID, or File ID missing.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/files/${fileId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert(`Failed to download ${fileName}. Please try again.`);
    }
  };

  const handleDeleteClick = (fileId, fileName) => {
    setFileToDelete({ id: fileId, name: fileName });
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!fileToDelete) return;
    const token = getToken();
    if (!token || !projectId || !fileToDelete.id) {
      alert("Authentication token, Project ID, or File ID missing.");
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/files/${fileToDelete.id}/delete`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      fetchFiles();
      setShowDeleteConfirm(false);
      setFileToDelete(null);
      setNotification({ isVisible: true, type: 'success', message: `File '${fileToDelete.name}' deleted successfully!` });
    } catch (error) {
      console.error("Error deleting file:", error);
      setNotification({ isVisible: true, type: 'error', message: `Failed to delete '${fileToDelete.name}'.` });
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setFileToDelete(null);
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.includes('pdf')) {
      return (
        <div className="w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center border border-red-100">
          <div className="text-center">
            <div className="w-8 h-10 bg-red-500 rounded-sm flex items-center justify-center mb-1">
              <span className="text-white text-xs font-bold">PDF</span>
            </div>
          </div>
        </div>
      );
    } else if (mimeType?.includes('wordprocessingml') || mimeType?.includes('msword')) {
      return (
        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center border border-blue-100">
          <div className="text-center">
            <div className="w-8 h-10 bg-blue-500 rounded-sm flex items-center justify-center mb-1">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" /></svg>
            </div>
          </div>
        </div>
      );
    } else {
      return (
        <div className="w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-100">
          <div className="text-center">
            <div className="w-8 h-10 bg-gray-500 rounded-sm flex items-center justify-center mb-1">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a2 2 0 00-2 2v8a2 2 0 002 2h2a2 2 0 002-2V4a2 2 0 00-2-2H9z" /></svg>
            </div>
          </div>
        </div>
      );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };


  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading files...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {uploading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md mx-auto shadow-2xl relative">
            <div className="text-center p-6">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Uploading File<span className="inline-block w-5 text-left">{loadingDots}</span>
              </h3>
              <p className="text-gray-600 mb-6 truncate" title={uploadingFileName}>{uploadingFileName}</p>
              <p className="text-sm text-gray-500">Please wait...</p>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && fileToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md mx-auto shadow-2xl relative">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete File</h3>
              <p className="text-gray-600 mb-6">Are you sure you want to delete "{fileToDelete.name}"? This action cannot be undone.</p>
              <div className="flex justify-center space-x-3">
                <button onClick={handleDeleteCancel} className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                <button onClick={handleDeleteConfirm} className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Project Files</h2>
        </div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700">Sort by:</span>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white">
              <option value="date">Upload Date</option>
              <option value="alphabetical">Alphabetical</option>
            </select>
            <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')} className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors flex items-center space-x-2 bg-white">
              <span>{sortOrder === 'asc' ? 'Ascending' : 'Descending'}</span>
              <svg className={`w-4 h-4 transition-transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
            </button>
            <span className="text-sm font-medium text-gray-700">Filter by user:</span>
            <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white">
              <option value="All">All Users</option>
              {teamMembers && teamMembers.map(member => (
                <option key={member._id} value={member._id}>{member.username}</option>
              ))}
            </select>
          </div>
          <div className="text-sm text-gray-500">{sortedFiles.length} file{sortedFiles.length !== 1 ? 's' : ''}</div>
        </div>
        <div className="space-y-2">
          {/* --- START: هذا هو التعديل الوحيد والمطلوب --- */}
          {sortedFiles.length > 0 && (
            <div className="grid grid-cols-6 gap-4 items-center px-4 pb-2 border-b border-gray-200">
              <div className="col-span-2">
                <h4 className="text-sm font-semibold text-gray-600 text-left pl-16">File name</h4>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-600">Uploaded by :</h4>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-600">Upload date</h4>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-600">Size</h4>
              </div>
              <div className="col-span-1"></div> {/* Placeholder for buttons column */}
            </div>
          )}
          {/* --- END: نهاية التعديل --- */}

          {sortedFiles.length > 0 ? (
            sortedFiles.map((file) => (
              <div key={file._id} className="grid grid-cols-6 gap-4 items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-4 col-span-2">
                  {getFileIcon(file.mimeType)}
                  <h3 className="font-semibold text-gray-900 text-base">{file.fileName}</h3>
                </div>
                <p className="text-sm text-gray-900 mt-1">{file.uploadedBy?.username || 'Unknown User'}</p>
                <p className="text-sm text-gray-900 font-medium">{formatDate(file.createdAt || file.uploadedAt)}</p>
                <p className="text-sm text-gray-900 mt-1">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                <div className="flex items-center justify-end space-x-2">
                  <button onClick={() => handleDownload(file._id, file.fileName)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <span>Download</span>
                  </button>
                  <button onClick={() => handleDeleteClick(file._id, file.fileName)} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
              {userFilter !== 'All' ? (
                <p className="text-gray-500">No files found for this user.</p>
              ) : (
                <>
                  <p className="text-gray-500">No files uploaded yet</p>
                  <p className="text-sm text-gray-400 mt-1">Upload your first file to get started</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <button onClick={() => fileInputRef.current?.click()} className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 z-50 group transform hover:scale-105" title="Upload File">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
        <div className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-900 text-white text-sm px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">
          Upload File
          <div className="absolute left-full top-1/2 transform -translate-y-1/2 w-0 h-0 border-l-4 border-l-gray-900 border-t-4 border-t-transparent border-b-4 border-b-transparent"></div>
        </div>
      </button>
      <input ref={fileInputRef} type="file" multiple onChange={handleFileUpload} className="hidden" />
      
      {notification.isVisible && (
        <NotificationPopup
          isVisible={notification.isVisible}
          type={notification.type}
          message={notification.message}
          onClose={() => setNotification({ ...notification, isVisible: false })}
        />
      )}

    </div>
  );
};

export default FilesSection;
