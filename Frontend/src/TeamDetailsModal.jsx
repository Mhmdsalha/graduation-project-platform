import React, { useState, useEffect } from 'react';
import NotificationPopup from './NotificationPopup';

const TeamDetailsModal = ({ isOpen, onClose, teamData, onSetFinalDiscussion, onViewTasks, onUpdateTeamData }) => {
  // States for Tasks
  const [showTasks, setShowTasks] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [taskFilter, setTaskFilter] = useState('all');

  // States for Files
  const [showFiles, setShowFiles] = useState(false);
  const [files, setFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [fileUserFilter, setFileUserFilter] = useState('all');

  // General Modal States
  const [showDiscussionModal, setShowDiscussionModal] = useState(false);
  const [discussionDate, setDiscussionDate] = useState('');
  const [showProjectDescription, setShowProjectDescription] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setShowTasks(false);
      setTasks([]);
      setShowFiles(false);
      setFiles([]);
      setFileUserFilter('all');
      setShowDiscussionModal(false);
      setShowProjectDescription(false);
      setShowNotification(false);
      setNotificationMessage('');
    }
  }, [isOpen]);

  const filteredFiles = files.filter(file => {
    if (fileUserFilter === 'all') {
      return true;
    }
    return file.uploadedBy?._id === fileUserFilter;
  });

  const showNotificationMessage = (message) => {
    setNotificationMessage(message);
    setShowNotification(true);
    setTimeout(() => setShowNotification(false), 3000);
  };

  const handleViewFiles = async () => {

    setShowTasks(false);

    if (showFiles) {
      setShowFiles(false);
      return;
    }
    setFilesLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/projects/${teamData.projectId}/files/list`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        }
        );
      if (response.ok) {
        const data = await response.json();
        setFiles(data.data || []);
      } else {
        console.error("Failed to fetch files:", await response.text());
        setFiles([]);
      }
    } catch (error) {
      console.error("Error fetching files:", error);
      setFiles([]);
    } finally {
      setFilesLoading(false);
      setShowFiles(true);
    }
  };

  const handleDownloadFile = async (fileId, fileName) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/projects/${teamData.projectId}/files/${fileId}/download`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
        );
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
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
      showNotificationMessage(`Failed to download ${fileName}.`);
    }
  };

  const handleViewTasks = async () => {

    setShowFiles(false);

    if (showTasks) {
      setShowTasks(false);
      return;
    }
    setTasksLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/supervisors/tasks/${teamData.projectId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
        );
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setTasks(data.data || []);
        } else {
          console.error("Failed to fetch tasks:", data.message);
          setTasks([]);
        }
      } else {
        const errorData = await response.json();
        console.error("Failed to fetch tasks:", errorData.message || response.statusText);
        setTasks([]);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
      setTasks([]);
    } finally {
      setTasksLoading(false);
      setShowTasks(true);
    }
  };

  const handleSetDiscussion = () => {
    setShowDiscussionModal(true);
  };

  const handleSaveDiscussion = async () => {
    if (discussionDate) {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `http://localhost:5000/projects/${teamData.projectId}/final-presentation`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ finalPresentationDate: discussionDate }  ),
          }
        );
        const data = await response.json();
        if (response.ok) {
          if (onUpdateTeamData) {
            const updatedTeamData = { 
              ...teamData, 
              finalPresentationDate: discussionDate,
              finalPresentation: { date: discussionDate }
            };
            onUpdateTeamData(updatedTeamData);
          }
          showNotificationMessage('Final presentation date set successfully!');
        } else {
          showNotificationMessage('Failed to set final presentation date: ' + (data.message || response.statusText));
        }
      } catch (error) {
        showNotificationMessage('Error setting final presentation date: ' + error.message);
      } finally {
        setShowDiscussionModal(false);
        setDiscussionDate("");
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in progress': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getFilterButtonColor = (filter) => {
    switch (filter) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-300';
      case 'in progress': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-50 text-gray-900 border-gray-300';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getTaskCountsByStatus = () => ({
    completed: teamData?.tasks?.completedTasks || 0,
    inProgress: teamData?.tasks?.inProgressTasks || 0,
    pending: teamData?.tasks?.pendingTasks || 0,
  });

  const getFilteredTasks = () => {
    if (taskFilter === 'all') return tasks;
    return tasks.filter(task => task.status?.toLowerCase() === taskFilter.toLowerCase());
  };

  const progressPercentage = teamData?.tasks?.completedTasks && teamData?.tasks?.totalTasks 
    ? Math.round((teamData.tasks.completedTasks / teamData.tasks.totalTasks) * 100) 
    : 0;

  const taskCounts = getTaskCountsByStatus();

  if (!isOpen || !teamData) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl z-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">Team Details</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 text-left">
                <h3 className="text-2xl font-bold mb-4">{teamData.projectName || 'No project name'}</h3>
                <button onClick={() => setShowProjectDescription(true)} className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg px-3 py-2 transition-all duration-200 flex items-center space-x-2 mb-4" title="View Project Description">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span className="text-sm font-medium">Project Description</span>
                </button>
                <div className="flex items-center space-x-2 mb-3">
                  <span className="text-green-100">Final Presentation Date:</span>
                  <span className="text-white font-medium">{teamData.finalPresentationDate ? new Date(teamData.finalPresentationDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not set yet'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-100">Team Status:</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${teamData.status === 'On Track' ? 'bg-green-500 text-white' : 'bg-orange-500 text-white'}`}>{teamData.status || 'On Track'}</span>
                </div>
              </div>
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Project Overview</h3>
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">Project Progress</span>
                <span className="text-sm font-bold text-gray-900">{progressPercentage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-green-500 h-2 rounded-full transition-all duration-500 ease-out" style={{ width: `${progressPercentage}%` }}></div></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-green-50 rounded-xl border border-green-200"><div className="text-2xl font-bold text-green-600">{taskCounts.completed}</div><div className="text-sm text-green-700 font-medium">Completed</div></div>
              <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-200"><div className="text-2xl font-bold text-blue-600">{taskCounts.inProgress}</div><div className="text-sm text-blue-700 font-medium">In Progress</div></div>
              <div className="text-center p-4 bg-yellow-50 rounded-xl border border-yellow-200"><div className="text-2xl font-bold text-yellow-600">{taskCounts.pending}</div><div className="text-sm text-yellow-700 font-medium">Pending</div></div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Team Members</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teamData.teamMembers && teamData.teamMembers.length > 0 ? (
                teamData.teamMembers.map((member, index) => (
                  <div key={index} className="flex items-center space-x-3 p-4 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors">
                    <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">{member.username ? member.username.charAt(0).toUpperCase() : 'U'}</div>
                    <div><p className="font-medium text-gray-900">{member.username || 'Unknown User'}</p><p className="text-sm text-gray-600">{member.email || 'No email'}</p></div>
                  </div>
                ))
              ) : (<p className="text-gray-500 col-span-2 text-center py-8">No team members found</p>)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button onClick={handleSetDiscussion} className="w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg flex items-center justify-center space-x-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 002 2z" /></svg>
              <span>Set Final Date</span>
            </button>
            <button onClick={handleViewTasks} disabled={tasksLoading} className="w-full bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2">
              {tasksLoading ? (<><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div><span>Loading...</span></>) : (<><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg><span>{showTasks ? 'Hide Tasks' : 'View Tasks'}</span></>)}
            </button>
            <button onClick={handleViewFiles} disabled={filesLoading} className="w-full bg-purple-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-purple-700 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2">
              {filesLoading ? (<><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div><span>Loading...</span></>) : (<><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg><span>{showFiles ? 'Hide Files' : 'View Files'}</span></>)}
            </button>
          </div>

          {showFiles && (
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Project Files</h3>
                <div className="flex items-center space-x-2">
                  <label htmlFor="user-filter" className="text-sm font-medium text-gray-700 whitespace-nowrap">Filter by user:</label>
                  <select
                    id="user-filter"
                    value={fileUserFilter}
                    onChange={(e) => setFileUserFilter(e.target.value)}
                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2 focus:outline-none"
                  >
                    <option value="all">All Users</option>
                    {teamData.teamMembers && teamData.teamMembers.map(member => (
                      <option key={member._id} value={member._id}>{member.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-6 gap-4 items-center px-4 pb-2 border-b border-gray-200">
                  <div className="col-span-2">
                    <h4 className="text-sm font-semibold text-gray-600 text-left">File name</h4>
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
              {filteredFiles.length > 0 ? (
                <div className="space-y-3">
                  {filteredFiles.map((file) => (
                    <div key={file._id} className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:bg-gray-100 transition-colors flex items-center justify-between space-x-4">
                        <p className="flex-1 font-semibold text-gray-900 truncate text-left" title={file.fileName}>
                          {file.fileName}
                        </p>
                      <p className="w-32 text-sm text-gray-700 text-center truncate">
                        {file.uploadedBy?.username || 'Unknown'}
                      </p>
                      <p className="w-32 text-sm text-gray-700 text-center">
                        {formatDate(file.createdAt || file.uploadedAt)}
                      </p>
                      <p className="w-24 text-sm text-gray-700 text-center">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                      <button
                        onClick={() => handleDownloadFile(file._id, file.fileName)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2 flex-shrink-0"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        <span>Download</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No files found for the selected user.</p>
              )}
            </div>
          )}

          {showTasks && (
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Team Tasks</h3>
                <div className="relative">
                  <select value={taskFilter} onChange={(e) => setTaskFilter(e.target.value)} className={`${getFilterButtonColor(taskFilter)} text-sm rounded-lg px-3 py-2 pr-8 appearance-none cursor-pointer hover:opacity-80 transition-all duration-200 focus:outline-none focus:ring-0 border`} style={{ backgroundImage: 'none', borderRadius: '8px' }}>
                    <option value="all" style={{ backgroundColor: 'white', color: 'black' }}>All Tasks</option>
                    <option value="completed" style={{ backgroundColor: 'white', color: 'black' }}>Completed</option>
                    <option value="in progress" style={{ backgroundColor: 'white', color: 'black' }}>In Progress</option>
                    <option value="pending" style={{ backgroundColor: 'white', color: 'black' }}>Pending</option>
                    <option value="overdue" style={{ backgroundColor: 'white', color: 'black' }}>Overdue</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none"><svg className="w-4 h-4 text-current opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg></div>
                </div>
              </div>
              {getFilteredTasks().length > 0 ? (
                <div className="space-y-3">
                  {getFilteredTasks().map((task, index) => (
                    <div key={index} className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:bg-gray-100 transition-colors">
                      <div className="grid grid-cols-3 gap-4 items-center">
                        <div className="flex-1"><h4 className="font-semibold text-gray-900">{task.title || 'Unnamed Task'}</h4><p className="text-sm text-gray-600 mt-1"><span className="font-medium">Assigned to:</span> {task.assignedTo?.username || 'Unassigned'}</p></div>
                        <div className="flex justify-center"><span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>{task.status || 'No Status'}</span></div>
                        <div className="flex justify-end"><span className="text-sm text-gray-600 font-medium">Due: {formatDate(task.dueDate)}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (<p className="text-gray-500 text-center py-8">{taskFilter === 'all' ? 'No tasks found for this team' : `No ${taskFilter} tasks found`}</p>)}
            </div>
          )}
        </div>

        {/* Other Modals and Notifications */}
        {showProjectDescription && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-6"><h3 className="text-xl font-bold text-gray-900">Project Description</h3><button onClick={() => setShowProjectDescription(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div>
              <div className="space-y-4"><p className="text-gray-700 leading-relaxed text-center">{teamData.description || 'No description available'}</p><div className="flex justify-end"><button onClick={() => setShowProjectDescription(false)} className="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-700 transition-all duration-200">Close</button></div></div>
            </div>
          </div>
        )}
        {showDiscussionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-6"><h3 className="text-xl font-bold text-gray-900">Set Final Presentation Date</h3><button onClick={() => setShowDiscussionModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div>
              <div className="space-y-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-2">Presentation Date</label><input type="date" value={discussionDate} onChange={(e) => setDiscussionDate(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50" /></div>
                <div className="flex justify-end space-x-3"><button onClick={() => setShowDiscussionModal(false)} className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors font-medium">Cancel</button><button onClick={handleSaveDiscussion} disabled={!discussionDate} className="bg-blue-600 text-white px-6 py-2 rounded-xl font-medium hover:bg-blue-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed">Save Date</button></div>
              </div>
            </div>
          </div>
        )}
        {showNotification && (
          <div className="fixed top-4 right-4 z-50">
            <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg shadow-lg max-w-sm">
              <div className="flex items-center"><svg className="w-5 h-5 text-green-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg><p className="text-sm font-medium">{notificationMessage}</p><button onClick={() => setShowNotification(false)} className="ml-3 text-green-600 hover:text-green-800"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamDetailsModal;
