import React, { useEffect, useRef, useState } from "react";
import { makeSocket } from "./socket";
import { jwtDecode } from "jwt-decode";


export default function DiscussionSection({ teamMembers = [], supervisor = null, projectId, userId, userName }) {
  const [activeTab, setActiveTab] = useState("team"); // 'team' | 'supervisor'
  const [messages, setMessages] = useState({ team: [], supervisor: [] });
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const socketRef = useRef(null);
  const endRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [stickyDate, setStickyDate] = useState('');
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  // Get token from localStorage
  const token = localStorage.getItem("token");
  
  // Ensure userId is available - fallback to localStorage if not provided as prop
  const [currentUserId, setCurrentUserId] = useState(null);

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

    // دالة تجميع الرسائل حسب التاريخ
  const groupMessagesByDate = (messages) => {
    if (!messages || messages.length === 0) return [];
    const grouped = [];
    let lastDate = null;
    // ▼▼▼ استبدل الدالة القديمة بهذه الدالة الجديدة بالكامل ▼▼▼
// ... داخل دالة groupMessagesByDate

    // ▼▼▼ استبدل هذه الدالة المساعدة بالكامل ▼▼▼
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

    // ▲▲▲ نهاية الدالة الجديدة ▲▲▲

// ... باقي كود دالة groupMessagesByDate يبقى كما هو

    // ▲▲▲ نهاية الدالة الجديدة ▲▲▲

    messages.forEach(message => {
      const messageDate = new Date(message.createdAt).toDateString();
      if (messageDate !== lastDate) {
        grouped.push({ type: 'date_marker', id: `date-${messageDate}`, date: getDisplayDate(message.createdAt) });
        lastDate = messageDate;
      }
      grouped.push({ ...message, type: 'message' });
    });
    return grouped;
  };

  // دالة التحكم في التمرير ورأس التاريخ اللاصق
  const handleScroll = (e) => {
    const container = e.currentTarget;
    if (!container) return;

    // زدنا المسافة قليلاً لجعل الإخفاء أكثر استجابة
    const isAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 50;

    // --- ▼▼▼ هذا هو المنطق الجديد للتحكم بالزر ▼▼▼ ---
    if (isAtBottom) {
      if (showScrollToBottom) setShowScrollToBottom(false);
    } else {
      if (!showScrollToBottom) setShowScrollToBottom(true);
    }
    // --- ▲▲▲ نهاية المنطق الجديد ▲▲▲ ---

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



  // اجلب currentUserId من الـ token مثل test.html
useEffect(() => {
  const getUserIdFromToken = () => {
    // أولوية للـ prop userId لو متوفر
    if (userId) return String(userId);

    // إذا لا، نحاول نفك الـ JWT من الـ token المخزن
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = jwtDecode(token); // يفك الـ JWT
        // عادة يكون الـ id في decoded.id زي ما في test.html
        if (decoded?.id) return String(decoded.id);
        // fallback لو الـ id باسم آخر
        if (decoded?._id) return String(decoded._id);
      } catch (e) {
        console.error("Error decoding token:", e);
      }
    }

    // إذا ما في شيء
    return null;
  };

  setCurrentUserId(getUserIdFromToken());
}, [userId]);


  console.log("DiscussionSection - userId prop:", userId, "currentUserId:", currentUserId); // Debug log

 // الكود الجديد
useEffect(() => {
    if (!token || !projectId || !currentUserId) return;

    // فقط أنشئ اتصالاً جديداً إذا لم يكن هناك واحد بالفعل
    if (!socketRef.current) {
      const socket = makeSocket(token);
      socketRef.current = socket;

      socket.on("connect", () => {
        console.log("✅ Socket connected:", socket.id);
        // انضم إلى الغرفة النشطة فوراً بعد الاتصال
        socket.emit("joinProject", { projectId, roomType: activeTab });
      });

      socket.on("disconnect", () => console.log("❌ Socket disconnected"));
      
      socket.on("error", (err) => console.error("Socket Error:", err));

      // استمع لسجل الرسائل للغرفة الحالية
      // الكود الجديد والمحسن
      socket.on("messageHistory", (msgs) => {
        setMessagesLoading(true);
        
        // تحديد الغرفة من البيانات الواردة نفسها لضمان الدقة
        const room = msgs.length > 0 ? msgs[0].roomType : activeTab;

        setMessages(prev => ({
          ...prev,
          // ضع الرسائل في الغرفة الصحيحة دائماً
          [room]: msgs || [] 
        }));

        setMessagesLoading(false);
        setTimeout(() => endRef.current?.scrollIntoView(), 100);
      });


      // استمع للرسائل الجديدة الواردة (تم تبسيطه)
      socket.on("receiveMessage", (msg) => {
        // أضف الرسالة إلى الغرفة الصحيحة في الحالة
        setMessages(prev => {
            const roomMessages = prev[msg.roomType] || [];
            // تحقق من عدم وجود الرسالة لتجنب التكرار
            if (roomMessages.some(m => m._id === msg._id)) {
                return prev;
            }
            return {
                ...prev,
                [msg.roomType]: [...roomMessages, msg]
            };
        });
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
  }, [token, projectId, currentUserId]); // <-- لاحظ: تم حذف `activeTab` من هنا

  // الكود الجديد الذي يجب إضافته بالكامل
useEffect(() => {
    if (socketRef.current?.connected) {
      setMessagesLoading(true);
      // أرسل حدث الانضمام للغرفة الجديدة عند تغيير التبويب
      socketRef.current.emit("joinProject", { projectId, roomType: activeTab });
    }
  }, [activeTab, projectId]); // <-- هذا الكود يعمل فقط عند تغيير التبويب


  // Auto scroll to bottom when messages change or tab changes
  // الكود الجديد
  // Auto scroll to bottom CONDITIONALLY
useEffect(() => {
  const chat = chatContainerRef.current;
  if (!chat) return; // تأكد من أن حاوية الدردشة موجودة

  // المعادلة السحرية للتحقق مما إذا كان المستخدم في الأسفل
  const isScrolledToBottom = chat.scrollHeight - chat.scrollTop <= chat.clientHeight + 150;

  // الشرط: فقط إذا كان المستخدم في الأسفل، قم بالتمرير التلقائي
  if (isScrolledToBottom) {
    setTimeout(() => {
      // التمرير الفوري بدلاً من الناعم
      endRef.current?.scrollIntoView(); 
    }, 100);
  }
  // إذا كان المستخدم في الأعلى، لن يتم تنفيذ أي شيء.
  
}, [messages[activeTab]]); // <-- اجعل اعتماديته على رسائل التبويب النشط

  

  // الكود الجديد
const handleSend = () => {
    if (!newMessage.trim() || !socketRef.current) return;

    const messageData = {
      projectId,
      roomType: activeTab,
      content: newMessage.trim()
    };

    // فقط أرسل الرسالة إلى السيرفر
    socketRef.current.emit("sendMessage", messageData);
    
    setNewMessage("");
  };


  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const scrollToBottom = () => {

  const chat = chatContainerRef.current;

  if (!chat) return;

  const remainingScroll = chat.scrollHeight - chat.scrollTop - chat.clientHeight;
  const behavior = remainingScroll > chat.clientHeight * 2 ? 'auto' : 'smooth';

  setShowScrollToBottom(false);

  endRef.current?.scrollIntoView({ behavior: behavior });
};


  const currentMessages = messages[activeTab] || [];
  const groupedMessages = groupMessagesByDate(currentMessages);

  // تحسب لون الـ HSL بناءً على string (اسم المستخدم أو id)
const getAvatarColor = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = hash % 360; // hue من 0 إلى 359
  return `hsl(${hue}, 60%, 50%)`; // لون HSL جميل وسط
};




  return (
    <div className="bg-white rounded-2xl shadow-lg h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        
        {/* Tabs */}
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab("team")}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
              activeTab === "team"
                ? "bg-blue-500 text-white shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            Team Chat
          </button>
          <button
            onClick={() => setActiveTab("supervisor")}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
              activeTab === "supervisor"
                ? "bg-blue-500 text-white shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            Team & Supervisor Chat
          </button>
        </div>
      </div>

    
      {/* Messages */}
      <div ref={chatContainerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto p-6 relative" style={{ height: 'calc(100vh - 300px)' }}>
        {/* رأس التاريخ اللاصق */}
          {stickyDate && (
            <div className={`sticky top-2 flex justify-center z-10 transition-opacity duration-300 ${isScrolling ? 'opacity-100' : 'opacity-0'}`}>
              <span className="bg-gray-800 bg-opacity-60 text-white text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-sm">
                {stickyDate}
              </span>
            </div>
          )}

          {/* عرض الرسائل المجمعة */}
          {messagesLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Loading messages...</span>
            </div>
          ) : groupedMessages.length > 0 ? (
              // ... (الكود السابق)
// ▼▼▼ استبدل كل محتوى .map() بهذا الكود الجديد ▼▼▼
groupedMessages.map((item, index) => {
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

  // 2. إذا كان العنصر رسالة، قم بتطبيق المنطق الحالي نفسه
  const message = item;
  const isCurrentUser = (message.sender?._id && currentUserId && message.sender._id.toString() === currentUserId.toString());

  // منطق إظهار معلومات المرسل (يبقى كما هو من الكود الأصلي)
  const prevItem = groupedMessages[index - 1];
  const prevMessage = prevItem?.type === 'message' ? prevItem : null;
  const showSenderInfo = 
    !isCurrentUser && 
    (!prevMessage || prevMessage.sender?._id !== message.sender?._id);

  return (
    <div key={message._id || index} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} ${showSenderInfo ? 'mt-2' : 'mt-1'}`}>
      <div className={`max-w-xs lg:max-w-md`}>
        {showSenderInfo && (
          <div className="flex items-center mb-1">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium mr-2" style={{ backgroundColor: getAvatarColor(message.sender?._id || message.sender?.username || 'user') }}>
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
// ▲▲▲ نهاية الكود الجديد ▲▲▲

              // ... (الكود اللاحق)

          ) : (
            <div className="flex items-center justify-center py-8">
              <p className="text-gray-500">No messages yet. Start the conversation!</p>
            </div>
          )}

          <div className="sticky bottom-4 flex justify-end pr-2 pointer-events-none">
          {showScrollToBottom && (
            <button
              onClick={scrollToBottom}
              className="pointer-events-auto w-10 h-10 bg-gray-500 rounded-full shadow-md flex items-center justify-center text-white hover:bg-gray-600 transition-all duration-300"
              aria-label="Scroll to bottom"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v14m-4-4l4 4 4-4" />
              </svg>
            </button>
          )}
        </div>
          <div ref={endRef} />
      </div>

      {/* Message Input */}
      <div className="p-6 border-t border-gray-100 bg-white sticky bottom-0 z-10">
        <div className="flex items-end space-x-3">
          <div className="flex-1 relative">
            <textarea
              dir="auto"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm bg-gray-50 transition-all duration-200 text-right"
              rows="1"
              style={{ minHeight: '48px', maxHeight: '120px' }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!newMessage.trim()}
            className="w-12 h-12 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-105 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

