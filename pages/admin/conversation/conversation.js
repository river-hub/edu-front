// pages/admin/conversation/conversation.js
import { baseUrl } from '../../../utils/api';

const host="localhost:8081"
const app = getApp()

Page({
  data: {
    product: {},          // 商品信息
    messages: [],         // 消息列表
    inputValue: '',       // 输入框内容
    scrollTop: 0,         // 滚动位置
    userInfo: {},         // 当前用户信息
    socketOpen: false,    // WebSocket连接状态
    productId: ''  ,       // 商品ID
    conversationId:"",
    baseUrl: baseUrl, // 将 baseUrl 添加到 data 对象
    buyerImage: '',
    sellerImage: '',
    buyerId: null,
    sellerId: null,
    isCurrentUserSeller: false, // 判断当前登录用户是否是该商品的售卖者
  },

  onLoad(options) {
    this.setData({
      conversationId:options.conversationId,
      productId: options.productId,
      userInfo: wx.getStorageSync('adminInfo')
    })
    
    // 先加载商品信息以判断当前用户角色
    this.loadProductInfoAndSetRoles()
    
    // 初始化WebSocket - 移到loadProductInfoAndSetRoles()成功后再执行
    //this.initWebSocket()
  },

  loadProductInfoAndSetRoles() {
    
    wx.request({
      url: baseUrl + `/medMaterial/collect/${this.data.productId}/${this.data.userInfo.id}`,
      success: (res) => {
        const product = res.data.data;
        console.log("res:",res)
        console.log("loadProductInfoAndSetRoles:",product)
        this.setData({ product: product });

        // 判断当前登录用户是否是该商品的售卖者
        const isCurrentUserSeller = (this.data.userInfo.id === product.userId);
        this.setData({ isCurrentUserSeller: isCurrentUserSeller });
        console.log("is",isCurrentUserSeller)

        // 角色确定后，加载消息并初始化WebSocket
        this.loadHistoryMessages();
        // this.initWebSocket(); // Uncomment if WebSocket is needed
      },
      fail: (error) => {
        console.error('获取商品信息失败：', error);
        // 即使获取商品信息失败，也尝试加载消息，可能可以从消息中推断角色
        this.loadHistoryMessages();
        // this.initWebSocket();
      }
    });
  },

  // 初始化WebSocket连接
  initWebSocket() {
    const that = this
    wx.connectSocket({
      url: 'wss://'+host+'/ws/chat',
      header: {
        'Authorization': 'Bearer ' + app.globalData.token
      },
      success() {
        console.log('WebSocket连接成功')
      }
    })
    
    wx.onSocketOpen(() => {
      that.setData({ socketOpen: true })
      console.log('WebSocket连接已打开')
    })
    
    wx.onSocketMessage((res) => {
      const message = JSON.parse(res.data)
      that.receiveMessage(message)
    })
    
    wx.onSocketClose(() => {
      that.setData({ socketOpen: false })
      console.log('WebSocket连接已关闭')
    })
    
    wx.onSocketError((error) => {
      console.error('WebSocket错误:', error)
    })
  },

  // 格式化消息时间
  formatMessageTime(timeStr) {
    const date = new Date(timeStr);
    const now = new Date();

    // 获取今天和消息日期的零点时间戳
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const messageDayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

    // 计算天数差
    const diffDays = (todayStart - messageDayStart) / (1000 * 60 * 60 * 24);

    const hour = date.getHours().toString().padStart(2, '0');
    const minute = date.getMinutes().toString().padStart(2, '0');

    if (diffDays === 0) { // 今天
      return `${hour}:${minute}`;
    } else if (diffDays === 1) { // 昨天
      return `昨天 ${hour}:${minute}`;
    } else if (date.getFullYear() === now.getFullYear()) { // 今年但不是今天或昨天
      return `${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${hour}:${minute}`;
    } else { // 超过一年
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${hour}:${minute}`;
    }
  },

  // 加载历史消息
  loadHistoryMessages() {
    wx.request({
        url: baseUrl+`/messages/conversation/${this.data.conversationId}`,
      success: (res) => {
        console.log("data:"+res.data)
        const rawMessages = res.data;
        // 确保消息按发送时间升序排列（从旧到新）
        rawMessages.sort((a, b) => new Date(a.sendTime).getTime() - new Date(b.sendTime).getTime());
        if (rawMessages.length > 0) {
            const firstConversation = rawMessages[0].conversation;
            this.setData({
                buyerImage: baseUrl + '/' + firstConversation.buyerImage,
                sellerImage: baseUrl + '/' + firstConversation.sellerImage,
                buyerId: firstConversation.buyerId,
                sellerId: firstConversation.sellerId,
            });
        }

        const messages = rawMessages.map((msg, index, arr) => {
            let showTime = false;
            if (index === 0) {
                showTime = true; // 总是显示第一条消息的时间
            } else {
                const prevMsg = arr[index - 1];
                const currentTime = new Date(msg.sendTime).getTime();
                const prevTime = new Date(prevMsg.sendTime).getTime();
                // 如果时间间隔大于5分钟，则显示时间
                if ((currentTime - prevTime) / (1000 * 60) > 5) {
                    showTime = true;
                }
            }

            let senderAvatar = '';
            const isBuyerMessage = (msg.senderId === this.data.buyerId);
            const isSellerMessage = (msg.senderId === this.data.sellerId);

            if (isBuyerMessage) {
                senderAvatar = this.data.buyerImage;
            } else if (isSellerMessage) {
                senderAvatar = this.data.sellerImage;
            }

            // 为每条消息添加 isMyMessage 属性
            const isMyMessage = (msg.senderId === this.data.userInfo.id);

            return { ...msg, showTime, formattedTime: this.formatMessageTime(msg.sendTime), senderAvatar, isBuyerMessage, isSellerMessage, isMyMessage };
        });
        this.setData({messages: messages});
        this.scrollToBottom();
        this.markAsRead();
      }
    })
  },

  // 接收消息
  receiveMessage(newMessage) {
    const currentMessages = [...this.data.messages];
    let showTimeForNewMessage = false;

    if (currentMessages.length === 0) {
        showTimeForNewMessage = true; // 如果是第一条消息，显示时间
    } else {
        const lastMessage = currentMessages[currentMessages.length - 1];
        const newTime = new Date(newMessage.sendTime).getTime();
        const lastTime = new Date(lastMessage.sendTime).getTime();
        // 如果与上一条消息的时间间隔大于5分钟，则显示时间
        if ((newTime - lastTime) / (1000 * 60) > 5) {
            showTimeForNewMessage = true;
        }
    }

    // 确保 buyerId/sellerId/images 已设置，特别是对于收到的第一条消息
    if (currentMessages.length === 0 && newMessage.conversation) {
      this.setData({
        buyerId: newMessage.conversation.buyerId,
        sellerId: newMessage.conversation.sellerId,
        buyerImage: baseUrl + '/' + newMessage.conversation.buyerImage,
        sellerImage: baseUrl + '/' + newMessage.conversation.sellerImage,
      });
    } else if (currentMessages.length > 0 && this.data.buyerId === null) {
      // 备用：如果由于某种原因未设置，则从现有消息中获取
      this.setData({
        buyerId: currentMessages[0].conversation.buyerId,
        sellerId: currentMessages[0].conversation.sellerId,
        buyerImage: baseUrl + '/' + currentMessages[0].conversation.buyerImage,
        sellerImage: baseUrl + '/' + currentMessages[0].conversation.sellerImage,
      });
    }

    let senderAvatarForNewMessage = '';
    const isBuyerMessageForNewMessage = (newMessage.senderId === this.data.buyerId);
    const isSellerMessageForNewMessage = (newMessage.senderId === this.data.sellerId);

    if (isBuyerMessageForNewMessage) {
        senderAvatarForNewMessage = this.data.buyerImage;
    } else if (isSellerMessageForNewMessage) {
        senderAvatarForNewMessage = this.data.sellerImage;
    }

    // 为新消息添加 isMyMessage 属性
    const isMyMessageForNewMessage = (newMessage.senderId === this.data.userInfo.id);

    const formattedNewMessage = {
        ...newMessage,
        showTime: showTimeForNewMessage,
        formattedTime: this.formatMessageTime(newMessage.sendTime),
        senderAvatar: senderAvatarForNewMessage,
        isBuyerMessage: isBuyerMessageForNewMessage,
        isSellerMessage: isSellerMessageForNewMessage,
        isMyMessage: isMyMessageForNewMessage
    };

    this.setData({
        messages: [...currentMessages, formattedNewMessage]
    });
    this.scrollToBottom();
    
    // 标记为已读
    if (newMessage.senderId !== this.data.userInfo.id) {
      this.markAsRead()
    }
  },

  // 发送消息
  sendMessage() {
    console.log("cont:"+this.data.inputValue)
    const content = this.data.inputValue.trim()
 
    if (!content) return
    
    const message = {
      conversationId:this.data.conversationId,
      senderId: this.data.userInfo.id,
      content: content,
      createTime: new Date().getTime()
    }
    
    wx.request({
        url: baseUrl+`/messages/send`,
         method: 'POST',
         data:message,
         success:(res)=>{
             console.log("message:"+res.data);
             this.setData({ inputValue: '' })
             this.receiveMessage(res.data); 
         }
    })
  },


  // 标记消息为已读
  markAsRead() {
    console.log("consnId:"+this.data.conversationId);
    wx.request({
      url: baseUrl+'/messages/mark-read',
      method: 'GET',
      data: { conversationId:this.data.conversationId,
              userId:this.data.userInfo.id
         },
      success: (res) => {
        // 更新本地消息数组以反映"已读"状态
        const updatedMessages = this.data.messages.map(msg => {
          // 如果是对方的消息且当前是未读状态，则标记为已读
          if (msg.senderId !== this.data.userInfo.id && msg.isRead === false) {
            return { ...msg, isRead: true };
          }
          return msg;
        });
        this.setData({ messages: updatedMessages });
        console.log('消息已标记为已读，UI已更新。');
      },
      fail: (error) => {
        console.error('标记消息为已读失败:', error);
      }
    })
  },
  onInput(e) {
    this.setData({
        inputValue: e.detail.value
    });
   },
  // 滚动到底部
  scrollToBottom() {
    this.setData({ scrollTop: 99999 })
  },

  navigateToMaterialDetail() {
    wx.navigateTo({
      url: `/pages/user/material-detail/material-detail?id=${this.data.productId}`
    })
  },

  onUnload() {
    wx.closeSocket()
  }
})