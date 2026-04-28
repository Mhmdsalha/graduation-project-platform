import React, { useState, useEffect } from 'react';
import AddTaskModal from './AddTaskModal';
import TaskDetailsModal from './TaskDetailsModal';
import TeamDetailsModal from './TeamDetailsModal';
import NotificationPopup from './NotificationPopup';
import SupervisorDiscussionSection from './SupervisorDiscussionSection';

const SupervisorDashboard = ({ username, userType, onLogout, teamCode, projectData }) => {
  const [activeSection, setActiveSection] = useState('Dashboard');
  const [greeting, setGreeting] = useState('Good Morning');
  const [showAddTask, setShowAddTask] = useState(false);
  const [showTaskDetails, setShowTaskDetails] = useState(false);
  const [notificationType, setNotificationType] = useState('success');
  const [selectedTask, setSelectedTask] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showProjectDescription, setShowProjectDescription] = useState(false);
  const [hoveredDate, setHoveredDate] = useState(null);
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 });
  const [hoveredUpcomingDiscussions, setHoveredUpcomingDiscussions] = useState(false);
  const [upcomingDiscussionsHoverPosition, setUpcomingDiscussionsHoverPosition] = useState({ x: 0, y: 0 });
  
  // Supervisor specific states
  const [supervisorStatus, setSupervisorStatus] = useState('Available');
  const [maxProjects, setMaxProjects] = useState(5);
  const [showEditModal, setShowEditModal] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  
  // إضافة متغيرات مؤقتة للنافذة
  const [tempSupervisorStatus, setTempSupervisorStatus] = useState('Available');
  const [tempMaxProjects, setTempMaxProjects] = useState(5);
  
  // Initialize with empty data - will be populated from backend
  const [recentActivities, setRecentActivities] = useState([]);
  const [supervisedTeams, setSupervisedTeams] = useState([]);
  const [upcomingDiscussions, setUpcomingDiscussions] = useState([]);
  const [finalPresentationDates, setFinalPresentationDates] = useState([]);
  const [totalTeams, setTotalTeams] = useState(0);
  const [upcomingDiscussionsCount, setUpcomingDiscussionsCount] = useState(0);
  
  const handleUpdateTeamData = (updatedTeamData) => {
    // Update the supervised teams array with the new data
    setSupervisedTeams(prevTeams => 
      prevTeams.map(team => 
        team.projectId === updatedTeamData.projectId 
          ? { ...team, ...updatedTeamData }
          : team
      )
    );
    
    // Update selected team if it's the same team
    if (selectedTeam && selectedTeam.projectId === updatedTeamData.projectId) {
      setSelectedTeam(updatedTeamData);
    }
  };

  // Team Details Modal states
  const [showTeamDetails, setShowTeamDetails] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [viewDetailsLoading, setViewDetailsLoading] = useState(null); // إضافة state للتحكم في حالة التحميل

  const handleSaveChanges = async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    showNotificationMessage('error', 'Authentication error. Please login again.');
    return;
  }

  // التحقق من صحة البيانات قبل الإرسال
  if (tempMaxProjects < 1) {
    showNotificationMessage('error', 'Max projects must be at least 1');
    return; // منع إغلاق النافذة
  }

  // التحقق من حالة السوبرفايزر والمشاريع الحالية
  if (tempSupervisorStatus === 'Available' && totalTeams >= tempMaxProjects) {
    showNotificationMessage('error', `Supervisor already has ${totalTeams} projects, cannot assign more`);
    return; // منع إغلاق النافذة
  }

  try {
    const response = await fetch('http://localhost:5000/supervisors/status', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        status: tempSupervisorStatus,
        maxProjects: tempMaxProjects
      } )
    });

    const data = await response.json();

    if (response.ok) {
      // تحديث الحالة الأساسية فقط بعد نجاح العملية
      const updatedData = data.data; // data.data يحتوي على status و maxProjects
      setSupervisorStatus(updatedData.status);
      setMaxProjects(updatedData.maxProjects);
      
      showNotificationMessage('success', 'Settings updated successfully!');
      setShowEditModal(false);
    } else {
      showNotificationMessage('error', data.message || 'Failed to update settings.');
    }
  } catch (error) {
    console.error('Error updating supervisor settings:', error);
    showNotificationMessage('error', 'An error occurred while saving settings.');
  }
};

  // Update greeting based on time
  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      if (hour < 12) {
        setGreeting('Good Morning');
      } else if (hour < 18) {
        setGreeting('Good Afternoon');
      } else {
        setGreeting('Good Evening');
      }
    };

    updateGreeting();
    const interval = setInterval(updateGreeting, 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch data based on user type
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        
        // Fetch dashboard data from API
        const dashboardResponse = await fetch('http://localhost:5000/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (dashboardResponse.ok) {
          const dashboardData = await dashboardResponse.json();
          console.log('Dashboard data received:', dashboardData);
          
          if (dashboardData.data && dashboardData.data.role === 'Supervisor') {
            const data = dashboardData.data;
            setDashboardData(data);
            
            // Update supervisor status from backend
            if (data.status) {
              setSupervisorStatus(data.status);
            }

            // Update supervisor max projects from backend
            if (data.maxProjects !== undefined) {
              setMaxProjects(data.maxProjects);
            }

            // Set total teams from backend data
            setTotalTeams(data.totalTeams || 0);
            
            // Set upcoming discussions count from backend data
            if (data.upcomingDiscussions) {
              setUpcomingDiscussionsCount(data.upcomingDiscussions.count || 0);
            }
            
            // Set supervised teams from backend data
            if (data.supervisedTeams && Array.isArray(data.supervisedTeams)) {
              const formattedTeams = data.supervisedTeams.map((team, index) => ({
                id: team.id,
                projectId: team.id, // Add projectId for API calls
                name: team.projectName || `Project ${index + 1}`,
                projectName: team.projectName || `Project ${index + 1}`,
                projectDescription: team.projectDescription || 'No description available',
                description: team.projectDescription || 'No description available',
                project: team.projectName || `Project ${index + 1}`,
                status: team.ProjectStatus || team.status || 'On Track',
                avatar: team.projectName ? team.projectName.charAt(0).toUpperCase() : 'P',
                completionPercentage: team.completionPercentage || 0,
                finalPresentation: team.finalPresentation,
                finalPresentationDate: team.finalPresentation?.date || null,
                teamMembers: team.teamMembers || [],
                completedTasks: team.completedTasks || 0,
                totalTasks: team.totalTasks || 0,
                tasks: {
                  completedTasks: team.completedTasks || 0,
                  inProgressTasks: team.inProgressTasks || 0,
                  pendingTasks: team.pendingTasks || 0,
                  totalTasks: team.totalTasks || 0
                }
              }));
              setSupervisedTeams(formattedTeams);

              const presentationDates = formattedTeams
                .filter(team => team.finalPresentation && team.finalPresentation.date)
                .map(team => new Date(team.finalPresentation.date).toDateString());
              setFinalPresentationDates(presentationDates);
            } else {
              setSupervisedTeams([]);
            }
            
            // Set upcoming discussions from backend data
            if (data.upcomingDiscussions && data.upcomingDiscussions.nextDate) {
              // Create discussions array from backend data
              const discussions = [{
                id: 1,
                team: 'Upcoming Discussion',
                date: data.upcomingDiscussions.nextDate,
                time: '10:00 AM'
              }];
              setUpcomingDiscussions(discussions);
            } else {
              setUpcomingDiscussions([]);
            }
            
            // Set recent activities from backend data
            if (data.recentActivity && Array.isArray(data.recentActivity)) {
              const formattedActivities = data.recentActivity.map((activity, index) => ({
                id: activity._id || index + 1,
                type: 'project_update',
                message: `${activity.projectName} - Recent Update`,
                time: activity.updatedAt ? new Date(activity.updatedAt).toLocaleDateString('en-US', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
                })
                : 'Recently'
              }));
              setRecentActivities(formattedActivities);
            } else {
              setRecentActivities([]);
            }
          }
        } else {
          console.error('Failed to fetch dashboard data');
          setNotificationMessage('Failed to fetch dashboard data');
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 3000);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setNotificationMessage('Failed to fetch dashboard data');
        setShowNotification(true);
        setTimeout(() => setShowNotification(false), 3000);
      } finally {
        setLoading(false);
      }
    };
    
    if (userType === 'Supervisor') {
      fetchData();
    }
  }, [userType]);

  // Close notifications dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showNotificationsDropdown && !event.target.closest('.notifications-dropdown')) {
        setShowNotificationsDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotificationsDropdown]);

  const menuItems = [
    { id: 'Dashboard', name: 'Dashboard', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m0 0l-7 7-7-7M19 10v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1V9a1 1 0 00-1-1h-2a1 1 0 00-1 1v3m-3 0a1 1 0 001 1h2a1 1 0 001-1v-3" />
      </svg>
    ) },
    { id: 'Teams', name: 'Teams', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ) },
    { id: 'Discussion', name: 'Discussion', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ) },
    { id: 'Settings', name: 'Settings', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37a1.724 1.724 0 002.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ) }
  ];

  const handleMenuClick = (sectionId) => {
    setActiveSection(sectionId);
  };

  const handleNotifications = () => {
    setShowNotificationsDropdown(!showNotificationsDropdown);
  };

  const showNotificationMessage = (type, message) => {
    setNotificationMessage(message);
    setNotificationType(type); // إضافة هذا السطر فقط
    setShowNotification(true);
    setTimeout(() => setShowNotification(false), 3000);
  };

  // Calendar functions for discussions
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getDiscussionsForDate = (date) => {
    const discussions = upcomingDiscussions.filter(discussion => {
      if (!discussion.date) return false;
      const discussionDate = new Date(discussion.date);
      return discussionDate.toDateString() === date.toDateString();
    });

    const presentations = supervisedTeams.filter(team => {
      if (!team.finalPresentation || !team.finalPresentation.date) return false;
      const presentationDate = new Date(team.finalPresentation.date);
      return presentationDate.toDateString() === date.toDateString();
    }).map(team => ({
    id: team.id,
    projectName: team.name,   // <--- هذا السطر مضاف
    date: team.finalPresentation.date,
    time: team.finalPresentation.date ? new Date(team.finalPresentation.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
    type: 'finalPresentation',
    description: team.finalPresentation.description || team.name
  }))

    return { discussions, presentations };
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];
    const monthNames = [
      'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
      'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
    ];
    const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="h-10 flex items-center justify-center"></div>
      );
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const { discussions, presentations } = getDiscussionsForDate(date);
      const isToday = date.toDateString() === new Date().toDateString();
      const isSelected = date.toDateString() === selectedDate.toDateString();

      days.push(
        <div
          key={day}
          className={`h-10 flex items-center justify-center text-sm cursor-pointer relative ${
            isToday ? 'bg-blue-600 text-white rounded-lg font-bold' :
            isSelected ? 'bg-blue-100 text-blue-600 rounded-lg font-semibold' :
            'text-gray-700 hover:bg-gray-100 rounded-lg'
          }`}
          onClick={() => setSelectedDate(date)}
          onMouseEnter={(e) => {
            if (discussions.length > 0 || presentations.length > 0) {
              setHoveredDate(date);
              const rect = e.target.getBoundingClientRect();
              setHoverPosition({
                x: rect.left + rect.width / 2,
                y: rect.top
              });
            }
          }}
          onMouseLeave={() => setHoveredDate(null)}
        >
          {day}
          {discussions.length > 0 && (
            <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
              <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
            </div>
          )}
          {presentations.length > 0 && (
            <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2" style={{ marginBottom: discussions.length > 0 ? '8px' : '0' }}>
              <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg" style={{ height: '500px' }}>
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h3 className="text-lg font-bold text-gray-900">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <button
            onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map(day => (
            <div key={day} className="h-8 flex items-center justify-center text-sm font-medium text-gray-500">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days}
        </div>

        {/* Hover tooltip for discussions */}
        {hoveredDate && (
          <div 
            className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-3 max-w-xs"
            style={{
              left: `${hoverPosition.x}px`,
              top: `${hoverPosition.y - 10}px`,
              transform: 'translateX(-50%) translateY(-100%)'
            }}
          >
            <div className="text-sm font-semibold text-gray-900 mb-2">
              {hoveredDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </div>
            <div className="space-y-1">
              {getDiscussionsForDate(hoveredDate).discussions.map((item, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full bg-purple-500`}></div>
                  <span className="text-xs text-gray-700">{item.projectName || item.description}</span>
                </div>
              ))}
              {getDiscussionsForDate(hoveredDate).presentations.map((item, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full bg-purple-500`}></div>
                  <span className="text-xs text-gray-700">{item.projectName || item.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center space-x-6 mt-6 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
            <span className="text-gray-600">Discussions</span>
          </div>
        </div>
      </div>
    );
  };

  const renderSupervisorInfo = () => {
    return (
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 text-left">
            <h2 className="text-3xl font-bold mb-2 text-left">{greeting}, {username}</h2>
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-green-100">Status:</span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                supervisorStatus === 'Available' || supervisorStatus === 'available'
                  ? 'bg-green-500 text-white' 
                  : 'bg-red-500 text-white'
              }`}>
                {supervisorStatus}
              </span>
              <button
                onClick={() => {
                  setTempSupervisorStatus(supervisorStatus);
                  setTempMaxProjects(maxProjects);
                  setShowEditModal(true);
                }}
                className="ml-2 p-1 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            </div>
          </div>
          <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H9m0 0H5m0 0h2M7 7h10M7 11h10M7 15h10" />
            </svg>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white bg-opacity-10 rounded-lg p-3">
            <p className="text-sm text-green-100">Total Teams</p>
            <p className="text-2xl font-bold">{totalTeams}</p>
          </div>
          <div 
            className="bg-white bg-opacity-10 rounded-lg p-3 relative cursor-pointer"
            onMouseEnter={(e) => {
              if (dashboardData && dashboardData.upcomingDiscussions && dashboardData.upcomingDiscussions.message) {
                setHoveredUpcomingDiscussions(true);
                const rect = e.target.getBoundingClientRect();
                setUpcomingDiscussionsHoverPosition({
                  x: rect.left + rect.width / 2,
                  y: rect.top
                });
              }
            }}
            onMouseLeave={() => setHoveredUpcomingDiscussions(false)}
          >
            <p className="text-sm text-green-100">Upcoming Discussions</p>
            <p className="text-2xl font-bold">{upcomingDiscussionsCount}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderRecentActivity = () => {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg" style={{ height: '500px' }}>
        <h3 className="text-lg font-bold text-gray-900 mb-6">Recent Activity</h3>
        <div className="overflow-y-auto" style={{ height: 'calc(100% - 80px)' }}>
          <div className="space-y-4">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-4 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{activity.message}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {activity.time}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No recent activities</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderSupervisedTeams = () => {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-lg" style={{ height: '500px' }}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-900">Supervised Teams</h3>
          <span className="text-sm text-gray-500">{supervisedTeams.length} teams</span>
        </div>
        
        <div className="overflow-y-auto" style={{ height: 'calc(100% - 80px)' }}>
          <div className="space-y-4">
            {supervisedTeams.length > 0 ? (
              supervisedTeams.map((team) => (
                <div key={team.id} className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg transition-colors">
                  <div className="flex items-center space-x-4 flex-1 min-w-0">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                      {team.avatar}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-lg font-semibold text-gray-900 break-words leading-tight">
                        {team.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1 flex-shrink-0">
                    <div className={`w-2 h-2 rounded-full ${
                      team.status === 'On Track' ? 'bg-green-500' : 'bg-orange-500'
                    }`}></div>
                    <span className="text-xs text-gray-500">{team.status}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No supervised teams</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'Dashboard':
        return (
          <div className="space-y-8">
            {/* Supervisor Info */}
            {renderSupervisorInfo()}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Calendar */}
              <div className="lg:col-span-1">
                {renderCalendar()}
              </div>

              {/* Recent Activity */}
              <div className="lg:col-span-1">
                {renderRecentActivity()}
              </div>

              {/* Supervised Teams */}
              <div className="lg:col-span-1">
                {renderSupervisedTeams()}
              </div>
            </div>
          </div>
        );
      case 'Teams':
        return (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Supervised Teams</h2>
              <div className="text-sm text-gray-500">
                {supervisedTeams.length} teams under supervision
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {supervisedTeams.length > 0 ? (
                supervisedTeams.map((team) => (
                  <div key={team.id} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                          {team.avatar}
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 break-words">{team.name}</h3>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                        team.status === 'On Track' ? 'bg-green-100 text-green-800' : 
                        team.status === 'Needs Attention' ? 'bg-orange-100 text-orange-800' : 
                        'bg-red-100 text-red-800'
                      }`}>
                        {team.status}
                      </span>
                    </div>
                    
                    {/* Progress Section */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-600">Progress</span>
                        <span className="text-sm font-bold text-gray-900">{team.completionPercentage || 0}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${team.completionPercentage || 0}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <button 
                      onClick={async () => {
                        setViewDetailsLoading(team.id); // تعيين حالة التحميل للفريق المحدد
                        const token = localStorage.getItem('token');
                        try {
                          const response = await fetch(`http://localhost:5000/supervisors/team/${team.projectId}`, {
                            headers: { 'Authorization': `Bearer ${token}` }
                          });
                          if (response.ok) {
                            const data = await response.json();
                            console.log('Team details response:', data); // Debug log
                            setSelectedTeam({
                              projectId: data.data.project._id,
                              projectName: data.data.project.projectName,
                              description: data.data.project.description,
                              status: data.data.projectStatus,
                              teamMembers: data.data.project.members,
                              tasks: data.data.progressSummary,
                              finalPresentationDate: data.data.finalPresentation?.date || data.data.project.finalPresentation?.date || null,
                              finalPresentation: data.data.finalPresentation || data.data.project.finalPresentation || null
                            });
                            setShowTeamDetails(true);
                          } else {
                            console.error('Failed to fetch team details');
                          }
                        } catch (error) {
                          console.error('Error fetching team details:', error);
                        } finally {
                          setViewDetailsLoading(null); // إزالة حالة التحميل
                        }
                      }}
                      disabled={viewDetailsLoading === team.id}
                      className={`w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center space-x-2 ${
                        viewDetailsLoading === team.id ? 'cursor-wait opacity-75' : ''
                      }`}
                    >
                      {viewDetailsLoading === team.id ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>Loading...</span>
                        </>
                      ) : (
                        <span>View Details</span>
                      )}
                    </button>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <p className="text-gray-500">No supervised teams</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'Discussion':
        return <SupervisorDiscussionSection />;
      default:
        return (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{activeSection}</h2>
            <p className="text-gray-600">This section is under development.</p>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Fixed Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-white shadow-lg flex flex-col overflow-y-auto">
        <div className="flex-1 p-6">
          <nav>
            <ul className="space-y-2">
              {menuItems.map(item => (
                <li key={item.id}>
                  <button
                    onClick={() => handleMenuClick(item.id)}
                    className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors duration-200 ${
                      activeSection === item.id
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {item.icon}
                    <span className="font-medium">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* User Profile at Bottom of Sidebar */}
        <div className="border-t border-gray-200 p-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
              {username ? username.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{username || 'User'}</p>
              <p className="text-sm text-gray-500">{userType || 'Supervisor'}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area with left margin to account for fixed sidebar */}
      <div className="flex-1 flex flex-col ml-64">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200 p-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">{activeSection}</h1>
              <span className="px-3 py-1 text-sm font-medium rounded-full bg-purple-100 text-purple-800">
                {userType}
              </span>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <div className="relative notifications-dropdown">
                <button
                  onClick={handleNotifications}
                  className="text-gray-500 hover:text-gray-700 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9zM13.73 21a2 2 0 01-3.46 0" />
                  </svg>
                </button>
                
                {showNotificationsDropdown && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                    <div className="p-4 border-b border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
                    </div>
                    <div className="p-4">
                      <p className="text-gray-500 text-center">No new notifications</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Logout */}
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="text-gray-500 hover:text-gray-700 transition-colors p-2 hover:bg-gray-100 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 p-8 overflow-y-auto">
          {renderContent()}
        </main>
      </div>

      {/* Edit Supervisor Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Edit Supervisor Settings</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={tempSupervisorStatus}
                  onChange={(e) => setTempSupervisorStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="available">Available</option>
                  <option value="full">Full</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Max Projects</label>
                <input
                  type="number"
                  value={tempMaxProjects}
                  onChange={(e) => setTempMaxProjects(parseInt(e.target.value))}
                  min="1"
                  max="20"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            
            <div className="flex space-x-4 mt-6">
              <button
                onClick={() => {
                  setTempSupervisorStatus(supervisorStatus);
                  setTempMaxProjects(maxProjects);
                  setShowEditModal(false);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveChanges}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save Changes
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Confirm Logout</h2>
            <p className="text-gray-600 mb-6">Are you sure you want to logout? You will need to login again to access your dashboard.</p>
            
            <div className="flex space-x-4">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upcoming Discussions Hover Tooltip */}
      {hoveredUpcomingDiscussions && dashboardData && dashboardData.upcomingDiscussions && dashboardData.upcomingDiscussions.message && (
        <div 
          className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-4 max-w-xs"
          style={{
            left: `${upcomingDiscussionsHoverPosition.x}px`,
            top: `${upcomingDiscussionsHoverPosition.y - 10}px`,
            transform: 'translateX(-50%) translateY(-100%)'
          }}
        >
          <div className="text-sm text-gray-700">
            {dashboardData.upcomingDiscussions.message}
          </div>
        </div>
      )}

      {/* Team Details Modal */}
      {showTeamDetails && selectedTeam && (
        <TeamDetailsModal
          isOpen={showTeamDetails}
          onClose={() => {
            setShowTeamDetails(false);
            setSelectedTeam(null);
          }}
          teamData={selectedTeam}
          onUpdateTeamData={handleUpdateTeamData}
          onSetFinalDiscussion={() => {
            // Handle setting final discussion date
            console.log('Setting final discussion for team:', selectedTeam.name);
            // You can add your logic here for setting final discussion date
          }}
          onViewTasks={() => {
            // This is handled inside the TeamDetailsModal component
            console.log('Viewing tasks for team:', selectedTeam.name);
          }}
        />
      )}

      {/* Notification Popup */}
      {showNotification && (
      <NotificationPopup
        isVisible={showNotification}
        type={notificationType} // تغيير من "success" إلى {notificationType}
        message={notificationMessage}
        onClose={() => setShowNotification(false)}
      />
      )}
    </div>
  );
};

export default SupervisorDashboard;