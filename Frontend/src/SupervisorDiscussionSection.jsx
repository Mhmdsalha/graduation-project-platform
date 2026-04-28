import React, { useState, useEffect, useRef } from 'react';
import { makeSocket } from "./socket";
import { jwtDecode } from "jwt-decode";

const SupervisorDiscussionSection = () => {
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [supervisedTeams, setSupervisedTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const chatContainerRef = useRef(null);
  const isInitialHistory = useRef(true);
  const [stickyDate, setStickyDate] = useState('');
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);


  // Get userId from token like in DiscussionSection
  useEffect(() => {
    const getUserIdFromToken = () => {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const decoded = jwtDecode(token);
          if (decoded?.id) return String(decoded.id);
          if (decoded?._id) return String(decoded._id);
        } catch (e) {
          console.error("Error decoding token:", e);
        }
      }
      return null;
    };

    setCurrentUserId(getUserIdFromToken());
  }, []);

  // Fetch supervised teams from backend
  useEffect(() => {
    const fetchSupervisedTeams = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        // Use the getMyProjects API for supervisors
        const projectsResponse = await fetch('http://localhost:5000/supervisors/projects', {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (projectsResponse.ok) {
          const projectsData = await projectsResponse.json();
          console.log('Projects data received from getMyProjects:', projectsData);
          
          // Check if data exists and has projects array
          if (projectsData && projectsData.data && Array.isArray(projectsData.data.projects)) {
            console.log('Projects array:', projectsData.data.projects);
            // Transform projects data to match our component structure
            // ... داخل useEffect الخاص بـ fetchSupervisedTeams
            const transformedTeams = projectsData.data.projects.map(project => ({
              id: project.id,
              name: project.projectName,
              projectName: project.projectName || 'No project name',
              avatar: project.projectName ? project.projectName.substring(0, 2).toUpperCase() : 'PR',
              color: getRandomColor(),
              members: project.members || [],
              // **التعديل هنا**
              lastMessage: project.lastMessage ? project.lastMessage.content : 'No messages yet',
              lastMessageTime: project.lastMessage ? project.lastMessage.time : '',
              unreadCount: project.unreadCount || 0
            }));

            console.log('Transformed teams:', transformedTeams);
            setSupervisedTeams(transformedTeams);
          } else if (projectsData && Array.isArray(projectsData.data)) {
            // Fallback: if data is directly an array
            console.log('Projects array (direct):', projectsData.data);
            const transformedTeams = projectsData.data.map(project => ({
              id: project.id || project._id,
              name: project.projectName,
              projectName: project.projectName || 'No project name',
              avatar: project.projectName ? project.projectName.substring(0, 2).toUpperCase() : 'PR',
              color: getRandomColor(),
              members: project.members || [],
              lastMessage: project.lastMessage || 'No messages yet',
              lastMessageTime: project.lastMessageTime || '',
              unreadCount: project.unreadCount || 0
            }));
            console.log('Transformed teams (direct):', transformedTeams);
            setSupervisedTeams(transformedTeams);
          } else {
            console.log('Projects data structure is unexpected:', projectsData);
            setSupervisedTeams([]);
          }
        } else {
          console.error('Failed to fetch projects data, status:', projectsResponse.status);
          setSupervisedTeams([]);
        }
      } catch (error) {
        console.error('Error fetching supervised teams:', error);
        setSupervisedTeams([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSupervisedTeams();
  }, []);

  // Helper function to get random color for team avatars
  const getRandomColor = () => {
    const colors = [
      'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-red-500',
      'bg-yellow-500', 'bg-indigo-500', 'bg-pink-500', 'bg-teal-500'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  // Dummy data fallback
  const getDummySupervisedTeams = () => {
    const teams = [];
    for (let i = 1; i <= 20; i++) {
      teams.push({
        id: i,
        name: `Team ${String.fromCharCode(64 + i)}`,
        projectName: `Project ${i} - ${i % 2 === 0 ? 'Web Development' : 'Mobile App'}`,
        avatar: String.fromCharCode(64 + i) + String.fromCharCode(64 + i + 1),
        color: getRandomColor(),
        members: [
          { id: i * 10 + 1, name: `Student ${i * 2 - 1}`, avatar: `S${i * 2 - 1}`, color: getRandomColor() },
          { id: i * 10 + 2, name: `Student ${i * 2}`, avatar: `S${i * 2}`, color: getRandomColor() }
        ],
        lastMessage: `This is the last message for Team ${String.fromCharCode(64 + i)}.`,
        lastMessageTime: `${Math.floor(Math.random() * 12) + 1}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')} PM`,
        unreadCount: Math.floor(Math.random() * 5)
      });
    }
    return teams;
  };

  // Dummy messages for testing
  const getDummyMessages = (teamId) => {
    const messages = [];
    const senderNames = ['أحمد', 'سارة', 'محمد', 'فاطمة', 'خالد', 'نور', 'ليلى', 'عمر', 'مريم', 'Dr. Supervisor'];
    const senderAvatars = ['أ', 'س', 'م', 'ف', 'خ', 'ن', 'ل', 'ع', 'م', 'D'];
    const senderColors = ['bg-blue-400', 'bg-pink-500', 'bg-green-500', 'bg-purple-500', 'bg-indigo-500', 'bg-yellow-500', 'bg-red-500', 'bg-teal-500', 'bg-orange-500', 'bg-gray-600'];

    for (let i = 1; i <= 50; i++) {
      const isOwn = Math.random() > 0.5;
      const senderIndex = Math.floor(Math.random() * senderNames.length);
      messages.push({
        id: i,
        message: `هذه رسالة تجريبية رقم ${i} للفريق ${teamId}. لتجربة السكرول في منطقة الدردشة. هذا نص طويل لتجربة السكرول بشكل أفضل.`, 
        senderName: senderNames[senderIndex],
        senderAvatar: senderAvatars[senderIndex],
        senderColor: senderColors[senderIndex],
        timestamp: `${Math.floor(Math.random() * 24).toString().padStart(2, '0')}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')} ${Math.random() > 0.5 ? 'AM' : 'PM'}`, 
        isOwn: isOwn
      });
    }
    return messages;
  };

  // Socket connection and message handling
  // الكود الجديد
useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || !currentUserId) return;

    // فقط أنشئ اتصالاً جديداً إذا لم يكن هناك واحد بالفعل
    if (!socketRef.current) {
      const socket = makeSocket(token);
      socketRef.current = socket;

      socket.on("connect", () => console.log("✅ Supervisor socket connected:", socket.id));
      socket.on("disconnect", () => console.log("❌ Supervisor socket disconnected"));
      socket.on("error", (err) => console.error("Socket Error:", err));

      // استمع لسجل الرسائل (تم تحسينه)
      // استمع لسجل الرسائل (تم تحسينه)
      socket.on("messageHistory", (msgs) => {
        isInitialHistory.current = true;
        setMessagesLoading(true);
        setMessages(msgs || []); // ضع الرسائل مباشرة كما هي
        setMessagesLoading(false);
        // الانتقال الفوري بدلاً من الناعم
        setTimeout(() => messagesEndRef.current?.scrollIntoView(), 100);
      });


      // استمع للرسائل الجديدة الواردة (تم تبسيطه)
      // الكود الجديد والمعدل
// استمع للرسائل الجديدة الواردة (تم تبسيطه)
// الكود الجديد والمعدل
socket.on("receiveMessage", (msg) => {
  isInitialHistory.current = false;
  // ▼▼▼ التعديل الجوهري هنا ▼▼▼
  // استخدم دالة تحديث الحالة (updater function) مباشرة
  // هذا يضمن أنك تحصل دائمًا على أحدث نسخة من الحالة
  setMessages(currentMessages => {
    // تحقق من عدم وجود الرسالة مسبقًا لتجنب أي تكرار محتمل
    if (currentMessages.find(m => m._id === msg._id)) {
      return currentMessages;
    }
    return [...currentMessages, msg];
  });
  // ▲▲▲ نهاية التعديل ▲▲▲
});



      // ابدأ الاتصال
      socket.connect();
    }

    // دالة التنظيف عند إغلاق الصفحة
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [currentUserId]); // <-- لاحظ: يعمل مرة واحدة فقط عند توفر هوية المستخدم

  // الكود الجديد الذي يجب إضافته بالكامل
  useEffect(() => {
      // تأكد من وجود اتصال ومن اختيار فريق
      if (socketRef.current?.connected && selectedTeam) {
        setMessagesLoading(true);
        // أرسل حدث الانضمام لغرفة الفريق المحدد
        socketRef.current.emit("joinProject", { 
          projectId: selectedTeam.id, 
          roomType: "supervisor" 
        });
      }
    }, [selectedTeam]); // <-- هذا الكود يعمل فقط عند تغيير الفريق المختار


  // Auto scroll to bottom when new messages arrive or when team is selected
  // Auto scroll to bottom when new messages arrive or when team is selected
  // Auto scroll to bottom CONDITIONALLY
useEffect(() => {
  const chat = chatContainerRef.current;
  if (!chat) return; // تأكد من أن حاوية الدردشة موجودة

  // المعادلة السحرية:
  // chat.scrollHeight: الارتفاع الكلي لكل الرسائل.
  // chat.scrollTop: كم قام المستخدم بالتمرير من الأعلى.
  // chat.clientHeight: الارتفاع المرئي للصندوق.
  // إذا كان مجموع (ما تم تمريره + الارتفاع المرئي) قريباً من الارتفاع الكلي، فهذا يعني أن المستخدم في الأسفل.
  const isScrolledToBottom = chat.scrollHeight - chat.scrollTop <= chat.clientHeight + 150; // 150px كهامش أمان

  // الشرط: فقط إذا كان المستخدم في الأسفل، قم بالتمرير التلقائي
  if (isScrolledToBottom) {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView();
    }, 100);
  }
  // إذا لم يكن الشرط صحيحاً (المستخدم في الأعلى)، لن يتم تنفيذ أي شيء.
  
}, [messages]); // <-- اجعل اعتماديته على الرسائل فقط



useEffect(() => {
  // الشرط الجديد: لا تقم بالترتيب إذا كانت هذه هي الرسائل الأولية التي تم تحميلها
  if (isInitialHistory.current) {
    return; 
  }

  if (messages.length > 0 && selectedTeam) {
    const lastMessageInChat = messages[messages.length - 1];
    updateTeamsList(selectedTeam.id, lastMessageInChat);
  }
}, [messages]);



  // الكود الجديد
  // الكود الجديد والمعدل
  const handleSendMessage = () => {
  if (!newMessage.trim() || !selectedTeam || !socketRef.current) return;

  socketRef.current.emit("sendMessage", {
    projectId: selectedTeam.id,
    roomType: "supervisor",
    content: newMessage.trim()
  });
  
  setNewMessage('');
};


  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getAvatarColor = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = hash % 360;
    return `hsl(${hue}, 60%, 50%)`;
  };

  const handleTeamSelect = (team) => {
    setSelectedTeam(team);
    setMessages([]); // Clear messages when switching teams
    setMessagesLoading(true); // Start loading when selecting a team
  };

  // أضف هذه الدالة المساعدة الجديدة
    const updateTeamsList = (updatedTeamId, lastMessage) => {
    setSupervisedTeams(prevTeams => {
      const teamToUpdate = prevTeams.find(t => t.id === updatedTeamId);
      if (!teamToUpdate) return prevTeams;

      // **التعديل هنا**
      teamToUpdate.lastMessage = lastMessage.content;
      // تأكد من أننا نستخدم `createdAt` من كائن الرسالة
      teamToUpdate.lastMessageTime = lastMessage.createdAt; 

      const otherTeams = prevTeams.filter(t => t.id !== updatedTeamId);
      return [teamToUpdate, ...otherTeams];
    });
  };

  // دالة ذكية لتنسيق وقت الرسالة (باللغة الإنجليزية)
// دالة تنسيق الوقت (تعرض الوقت فقط دائماً)
const formatTimestamp = (isoString) => {
  if (!isoString) return '';
  const messageDate = new Date(isoString);
  return messageDate.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit', 
    hour12: true 
  });
};


// ▼▼▼ استبدل الدالة القديمة بهذه الدالة الجديدة بالكامل ▼▼▼
const formatLastMessageTime = (isoString) => {
  // إذا لم يكن هناك تاريخ، أرجع نصاً فارغاً
  if (!isoString) return '';

  const messageDate = new Date(isoString);
  const now = new Date();

  // إعداد التواريخ للمقارنة (بدون معلومات الوقت)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  // بداية الأسبوع (نفترض أن الأسبوع يبدأ يوم الأحد)
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());

  // 1. هل الرسالة اليوم؟
  if (messageDate >= startOfToday) {
    // يعرض الوقت فقط: "11:50 PM"
    return messageDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  // 2. هل الرسالة بالأمس؟
  if (messageDate >= startOfYesterday) {
    return 'Yesterday';
  }

  // 3. هل الرسالة خلال هذا الأسبوع؟
  if (messageDate >= startOfWeek) {
    // يعرض اسم اليوم: "Monday", "Tuesday", etc.
    return messageDate.toLocaleDateString('en-US', { weekday: 'long' });
  }

  // 4. إذا كانت أقدم من ذلك (الحالة الافتراضية)
  // يعرض التاريخ الرقمي: "9/10/2025"
  return messageDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
};
// ▲▲▲ نهاية الدالة الجديدة ▲▲▲


// دالة تجميع الرسائل حسب التاريخ
// ▼▼▼ استبدل هذه الدالة بالكامل ▼▼▼
const groupMessagesByDate = (messages) => {
  if (!messages || messages.length === 0) return [];

  const grouped = [];
  let lastDate = null;

  // دالة مساعدة لتحديد نص التاريخ (Today, Yesterday, or Date)
// ... داخل دالة groupMessagesByDate

    // ▼▼▼ استبدل هذه الدالة المساعدة بالكامل ▼▼▼
// ... داخل دالة groupMessagesByDate

    // ▼▼▼ استبدل هذه الدالة المساعدة بالكامل ▼▼▼
    const getDisplayDate = (date) => {
      const messageDate = new Date(date);
      const now = new Date();

      // إعداد التواريخ للمقارنة (بدون معلومات الوقت)
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);

      // 1. هل الرسالة اليوم؟
      if (messageDate >= startOfToday) {
        return 'Today';
      }

      // 2. هل الرسالة بالأمس؟
      if (messageDate >= startOfYesterday) {
        return 'Yesterday';
      }

      // 3. هل الرسالة خلال آخر 7 أيام؟
      if (messageDate >= sevenDaysAgo) {
        // يعرض اسم اليوم كاملاً: "Monday", "Tuesday", etc.
        return messageDate.toLocaleDateString('en-US', { weekday: 'long' });
      }

      // --- الشرط الجديد للسنوات السابقة ---
      // 4. هل الرسالة من سنة سابقة؟
      if (messageDate.getFullYear() < now.getFullYear()) {
        // يعرض التاريخ الرقمي الكامل: "9/24/2024"
        return messageDate.toLocaleDateString('en-US', {
          year: 'numeric',  // '2024'
          month: 'numeric', // '9'
          day: 'numeric',   // '24'
        });
      }
      
      // 5. إذا كانت أقدم من 7 أيام ولكن في نفس السنة (الحالة الافتراضية)
      // يعرض التاريخ بالشكل: "Wed, Sep 10"
      return messageDate.toLocaleDateString('en-US', {
        weekday: 'short', // 'Wed'
        month: 'short',   // 'Sep'
        day: 'numeric',   // '10'
      });
    };
    // ▲▲▲ نهاية الدالة الجديدة ▲▲▲

// ... باقي كود دالة groupMessagesByDate يبقى كما هو

    // ▲▲▲ نهاية الدالة الجديدة ▲▲▲

// ... باقي كود دالة groupMessagesByDate يبقى كما هو


  messages.forEach(message => {
    // نحصل على تاريخ الرسالة بدون وقت للمقارنة
    const messageDateStr = new Date(message.createdAt).toDateString(); 

    // إذا كان يوم الرسالة الحالية مختلفاً عن يوم الرسالة السابقة
    if (messageDateStr !== lastDate) {
      // 1. أضف "فاصل تاريخ" جديد إلى المصفوفة
      grouped.push({
        type: 'date_marker', // نوع خاص لنميزه لاحقاً
        id: `date-${messageDateStr}`, // معرّف فريد
        date: getDisplayDate(message.createdAt), // النص الذي سيظهر (Today, Yesterday, ...)
      });
      // 2. قم بتحديث `lastDate`
      lastDate = messageDateStr;
    }

    // 3. أضف الرسالة نفسها إلى المصفوفة
    grouped.push({ ...message, type: 'message' });
  });

  return grouped; // أرجع المصفوفة المجمعة الجديدة
};
// ▲▲▲ نهاية الدالة الجديدة ▲▲▲

const groupedMessages = groupMessagesByDate(messages);

// ... بعد دالة groupMessagesByDate

  const handleScroll = (e) => {
    const container = e.currentTarget;
    if (!container) return;

    // المعادلة للتحقق مما إذا كان المستخدم في أسفل الصفحة
    const isAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 5;

    console.log(`isAtBottom: ${isAtBottom}, current state: ${showScrollToBottom}`);
    // --- ▼▼▼ التعديل الرئيسي هنا ▼▼▼ ---
    // إذا كان المستخدم في الأسفل، قم بإخفاء الزر
    if (isAtBottom) {
      if (showScrollToBottom) console.log("Hiding button...");
      setShowScrollToBottom(false);
      if (isScrolling) setIsScrolling(false); // هذا يبقى كما هو
      return;
    } else {
      if (!showScrollToBottom) console.log("Showing button...");
      // إذا لم يكن في الأسفل (أي قام بالتمرير للأعلى)، قم بإظهار الزر
      setShowScrollToBottom(true);
    }
    // --- ▲▲▲ نهاية التعديل ▲▲▲ ---

    // إذا لم يكن المستخدم في الأسفل، فهذا يعني أنه يقوم بالتمرير يدوياً
    setIsScrolling(true);

    // ... باقي منطق تحديث نص التاريخ والمؤقت (يبقى كما هو) ...
    let currentStickyDate = '';
    const dateMarkers = container.querySelectorAll('[data-date-marker]');
    for (let i = 0; i < dateMarkers.length; i++) {
      const marker = dateMarkers[i];
      const markerRect = marker.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      if (markerRect.top <= containerRect.top + 10) {
        currentStickyDate = marker.getAttribute('data-date-marker');
      } else {
        break;
      }
    }
    
    if (stickyDate !== currentStickyDate) {
      setStickyDate(currentStickyDate);
    }

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 1000);
  };


  const scrollToBottom = () => {
    const chat = chatContainerRef.current;
    if (!chat) return;

    const remainingScroll = chat.scrollHeight - chat.scrollTop - chat.clientHeight;
    const behavior = remainingScroll > chat.clientHeight * 2 ? 'auto' : 'smooth';

    setShowScrollToBottom(false);

    messagesEndRef.current?.scrollIntoView({ behavior: behavior });
  };



// ... قبل جملة return



  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading discussions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Teams List Sidebar - Fixed width with scroll */}
      <div className="min-w-[280px] max-w-[370px] border-r border-gray-200 flex flex-col">
        {/* Fixed Header */}
        <div className="flex-shrink-0 p-6 border-b border-gray-100 bg-gray-50">
          <h2 className="text-xl font-bold text-gray-800">Team Discussions</h2>
          <p className="text-sm text-gray-500 mt-1">
            {supervisedTeams.length} supervised teams
          </p>
        </div>

        {/* Scrollable Teams List */}
        <div className="flex-1 overflow-y-auto" style={{ maxHeight: 'calc(4 * 100px)' }}>
          {supervisedTeams.length > 0 ? (
            supervisedTeams.map((team) => (
              <div
                key={team.id}
                onClick={() => handleTeamSelect(team)}
                className={`p-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                  selectedTeam?.id === team.id ? 'bg-blue-50 border-blue-200' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-12 h-12 rounded-full ${team.color} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                    {team.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900 truncate">{team.name}</h3>
                      {team.unreadCount > 0 && (
                        <span className="bg-blue-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                          {team.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs mt-1">
                      <p className="text-gray-500 truncate pr-2">
                        {team.lastMessage}
                      </p>
                      {team.lastMessageTime && (
                        <p className="text-gray-400 flex-shrink-0">
                          {formatLastMessageTime(team.lastMessageTime)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center">
              <p className="text-gray-500">No supervised teams found</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area - Fixed layout */}
      <div className="flex-1 flex flex-col">
        {selectedTeam ? (
          <>
            {/* Scrollable Messages Area */}
            <div ref={chatContainerRef}  onScroll={handleScroll} className="flex-1 overflow-y-auto p-6 relative">
              {stickyDate && ( // <-- الشرط الرئيسي الآن هو وجود تاريخ
                <div 
                  className={`sticky top-2 flex justify-center z-10 transition-opacity duration-300 ${
                    isScrolling ? 'opacity-100' : 'opacity-0' // <-- هذا هو التعديل
                  }`}
                >
                  <span className="bg-gray-800 bg-opacity-60 text-white text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-sm">
                    {stickyDate}
                  </span>
                </div>
              )}
              {messagesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-2 text-gray-600">Loading messages...</span>
                </div>
              ) : groupedMessages.length > 0 ? (
                // ...
// ▼▼▼ استبدل كل محتوى .map() بهذا الكود الجديد ▼▼▼
groupedMessages.map((item, index) => {
  // --- بداية التعديلات ---

  // 1. إذا كان العنصر هو فاصل تاريخ، اعرضه كفاصل ثابت و "data-date-marker" للتاريخ العائم
  if (item.type === 'date_marker') {
    return (
      <div key={item.id} data-date-marker={item.date} className="flex justify-center my-4">
        <span className="bg-gray-200 text-gray-600 text-xs font-semibold px-3 py-1 rounded-full">
          {item.date}
        </span>
      </div>
    );
  }

  // 2. إذا كان العنصر رسالة، قم بتطبيق المنطق القديم نفسه
  const message = item;
  const isCurrentUser = 
    (message.sender?._id && currentUserId && message.sender._id.toString() === currentUserId.toString()) ||
    (message.sender === currentUserId);

  // منطق إظهار معلومات المرسل (يبقى كما هو من الكود الأصلي)
  const prevItem = groupedMessages[index - 1];
  // نتأكد أن العنصر السابق رسالة وليس فاصل تاريخ
  const prevMessage = prevItem?.type === 'message' ? prevItem : null;
  const showSenderInfo = 
    !isCurrentUser && 
    (!prevMessage || prevMessage.sender?._id !== message.sender?._id);

  // --- نهاية التعديلات ---

  return (
    <div key={message._id || index} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} ${showSenderInfo ? 'mt-2' : 'mt-1'}`}>
      <div className={`max-w-xs lg:max-w-md`}>
        {showSenderInfo && (
          <div className="flex items-center mb-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium mr-2"
              style={{ backgroundColor: getAvatarColor(message.sender?._id || message.sender?.username || 'user') }}
            >
              {message.sender?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span className="text-xs font-semibold text-gray-600">{message.sender?.username}</span>
          </div>
        )}
        <div className={`relative px-4 py-2 rounded-2xl ${isCurrentUser ? 'bg-blue-500 text-white rounded-br-md' : 'bg-gray-100 text-gray-800 rounded-bl-md'}`}>
          <p dir="auto" className="text-sm leading-relaxed pr-16 text-right">{message.content}</p>
          <div className="absolute bottom-1 right-3">
            <span className={`text-xs ${isCurrentUser ? 'text-blue-100' : 'text-gray-500'}`}>
              {formatTimestamp(message.createdAt)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
})


              ) : (
                <div className="flex items-center justify-center py-8">
                  <p className="text-gray-500">No messages yet. Start the conversation!</p>
                </div>
              )}
              <div className="sticky bottom-4 flex justify-end pr-2 pointer-events-none">
                {/* 
                  - pointer-events-none على الحاوية لمنعها من اعتراض الفأرة.
                  - pointer-events-auto على الزر لجعله قابلاً للنقر.
                */}
                {showScrollToBottom && (
                  <button
                    onClick={scrollToBottom}
                    className="pointer-events-auto w-10 h-10 bg-gray-600 rounded-full shadow-md flex items-center justify-center text-white hover:bg-gray-600 transition-all duration-300"
                    aria-label="Scroll to bottom"
                  >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    {/* مسار يرسم الخط العمودي ثم رأسي السهم */}
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v14m-4-4l4 4 4-4" />
                  </svg>
                  </button>
                 )}
              </div>
              {/* --- ▲▲▲ نهاية الكود الجديد ▲▲▲ --- */}
              <div ref={messagesEndRef} />
            </div>

            {/* Fixed Message Input Area */}
            <div className="flex-shrink-0 p-6 border-t border-gray-100 bg-white">
              <div className="flex items-end space-x-3">
                <div className="flex-1 relative">
                  <textarea
                    dir="auto"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type a message to the team..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm bg-gray-50 transition-all duration-200"
                    rows="1"
                    style={{ minHeight: '48px', maxHeight: '120px' }}
                  />
                </div>
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className="w-12 h-12 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-105 active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Select a Team</h3>
              <p className="text-gray-600">Choose a team from the list to start a discussion</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupervisorDiscussionSection;

