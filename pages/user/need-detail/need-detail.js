// pages/user/need-detail/need-detail.js
//import { TickSystem } from '/XrFrame/systems';
import { baseUrl } from '../../../utils/api';

Page({
    data: {
        id: null,
        detail: null, // 需求详情
        commentList: [], // 评论列表
        commentInput: '',
        replyInput: '',
        replyToCommentId: null,
        replyToUserName: '',
        showReplyModal: false,
        baseUrl:baseUrl,
        quickComments: [
            { text: "😄", type: "emoji" },
            { text: "666", type: "text" },
            { text: "狠狠共情了", type: "text" },
            { text: "+1+1", type: "text" },
            { text: "带我一个", type: "text" },
            { text: "🥹", type: "emoji" }
        ],
        keyboardHeight: 0,
        commentInputFocus: false,
        replyInputFocus: false,
    },
    onLoad(options) {
        const id = options.id;
        this.setData({ id });
        const userInfo = wx.getStorageSync('adminInfo');
        const userId=userInfo?userInfo.id:-1;
        wx.request({
            url: `${baseUrl}/medMaterial/collect/${id}/${userId}`,
            method: 'GET',
            success: (res) => {
                if (res.statusCode === 200 && res.data && res.data.data) {
                    const data = res.data.data;

                    console.log("data:"+JSON.stringify(data));
                 
                    // 处理时间T
                    let updateTime = data.material?.updateTime || '';
                    if (typeof updateTime === 'string') {
                        updateTime = updateTime.replace('T', ' ');
                    }
                    data.displayTime=updateTime ? this.formatDisplayTime(updateTime) : ''
                    this.setData({detail: data });
                }
            }
        });
        this.loadComments();
    },
    // 加载评论
    loadComments() {
        const commodityId = this.data.id;
        const that = this;
        function processComment(comment) {
            /** 
            if (comment.userImage && !comment.userImage.startsWith('http')) {
                const separator = baseUrl.endsWith('/') || comment.userImage.startsWith('/') ? '' : '/';
                comment.userImage = baseUrl + separator + comment.userImage;
            }
            comment.user = comment.user ? comment.user : (comment.userId ? `用户${comment.userId}` : '匿名');
            if (Array.isArray(comment.replies) && comment.replies.length > 0) {
                comment.replies = comment.replies.map(processComment);
            }
            */
            return comment;
        }
        wx.request({
            url: `${baseUrl}/comments/${commodityId}`,
            method: 'GET',
            success(res) {
                if (res.statusCode === 200 && Array.isArray(res.data)) {
                    const comments = res.data.map(processComment);
                    that.setData({
                        commentList: comments
                    });
                } else {
                    that.setData({ commentList: [] });
                }
            },
            fail() {
                that.setData({ commentList: [] });
            }
        });
    },
    onPrivateTap(e){
        // 检查登录状态
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
          // 显示登录提示对话框
          wx.showModal({
            title: '提示',
            content: '此功能需要登录后才能使用',
            confirmText: '去登录',
            cancelText: '取消',
            success: (res) => {
              if (res.confirm) {
                // 用户点击"去登录"按钮
                wx.switchTab({
                  url: '/pages/user/profile/profile'
                });
              }
            }
          });
          return;
        }
    
        // 已登录，继续原有逻辑
        console.log("start conversation");
        const buyerId = userInfo.id;
        console.log("buyerId:" + buyerId);
        const sellerId = this.data.detail.userId;
        console.log("sellerId:" + sellerId);
        const productId = this.data.detail.id;
        
        wx.request({
          url: baseUrl+`/messages/conversation?buyerId=${buyerId}&&sellerId=${sellerId}&&productId=${productId}`,
          method: 'GET',
          success: (res) => {
            if (res.statusCode === 200) {
              console.log("res:" + res.data.id);
              const conversationId = res.data.id;
              wx.navigateTo({
                url: `/pages/admin/conversation/conversation?conversationId=${conversationId}&&productId=${productId}`,
              });
            }
          },
          fail: (error) => {
            console.error('创建会话失败：', error);
            wx.showToast({
              title: '创建会话失败',
              icon: 'none'
            });
          }
        });
      },
    onShareTap(e) {
       
       
        // 主动调起分享面板
        wx.showShareMenu({
            withShareTicket: true
        });
    
    },
        /**
     * 用户点击右上角分享
     */
    onShareAppMessage(res) {
        let item = this.data.detail;
        // 默认分享内容
        let title = '快来看看这个内容吧！';
        let path = '/pages/user/need-detail/need-detail?id='+this.data.id;
        let imageUrl = '';
        if (item) {
            title = item.note || item.name || '快来看看这个内容吧！';
            // 可根据实际情况拼接详情页path
            // path = `/pages/user/need/need?id=${item.id}`;
            imageUrl = (item.images && item.images.length > 0) ? baseUrl+'/'+item.images[0] : 
                                      (item.image || '');
            console.log("imageUrl:"+imageUrl);
        }
        // 清空shareItemIndex
        //this.setData({ shareItemIndex: null });
        return {
            title,
            path,
            imageUrl
        };
    },
    // 主评论输入框聚焦
    onCommentFocus(e) {
        this.setData({
            keyboardHeight: e.detail.height || 0,
            commentInputFocus: true
        });
    },
    // 主评论输入框失焦
    onCommentBlur(e) {
        this.setData({
            keyboardHeight: 0,
            commentInputFocus: false
        });
    },
    // 回复输入框聚焦
    onReplyFocus(e) {
        this.setData({
            keyboardHeight: e.detail.height || 0,
            replyInputFocus: true
        });
    },
    // 回复输入框失焦
    onReplyBlur(e) {
        this.setData({
            keyboardHeight: 0,
            replyInputFocus: false
        });
    },
    // 打开回复弹窗
    onReplyTap(e) {
        const commentId = e.currentTarget.dataset.commentId;
        let replyToUserName = '';
        function findUserName(list, id) {
            for (let i = 0; i < list.length; i++) {
                const item = list[i];
                if (item.id === id) return item.user || (item.userId ? `用户${item.userId}` : '匿名');
                if (item.replies && item.replies.length > 0) {
                    const name = findUserName(item.replies, id);
                    if (name) return name;
                }
            }
            return '';
        }
        replyToUserName = findUserName(this.data.commentList, commentId);
        this.setData({
            replyToCommentId: commentId,
            replyInput: '',
            replyToUserName,
            showReplyModal: true,
            replyInputFocus: true,
            keyboardHeight: 0
        });
    },
    // 关闭回复弹窗
    closeReplyModal() {
        this.setData({
            showReplyModal: false,
            replyInput: '',
            replyToCommentId: null,
            replyToUserName: '',
            replyInputFocus: false,
            keyboardHeight: 0
        });
    },
    // 回复输入
    onReplyInput(e) {
        this.setData({
            replyInput: e.detail.value
        });
    },
    // 发送回复
    sendReply(content) {
        const { replyInput, replyToCommentId, id } = this.data;
        const realContent = typeof content === 'string' ? content : replyInput;
        if (!realContent.trim()) return;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            return;
        }
        wx.request({
            url: `${baseUrl}/comments/reply`,
            method: 'POST',
            header: { 'content-type': 'application/json' },
            data: {
                content: realContent,
                userId: userInfo.id,
                commodityId: id,
                parentId: replyToCommentId
            },
            success: (res) => {
                const result = res.data;
                if (result.status === 'SUCCESS') {
                    wx.showToast({ title: '回复成功', icon: 'success' });
                    const detail=this.data.detail;
                    detail.commentCount=detail.commentCount+1;
                    this.setData({ replyInput: '', replyToCommentId: null, showReplyModal: false, replyInputFocus: false, keyboardHeight: 0, detail:detail });
                    this.loadComments();
                }else{
                    wx.showToast({
                        title: res.data.message || '回复失败',
                        icon: 'none',
                        duration: 3000
                      });
                }
            },
            fail: () => {
                wx.showToast({ title: '回复失败', icon: 'none' });
            }
        });
    },
    // 主评论输入
    onCommentInput(e) {
        this.setData({
            commentInput: e.detail.value
        });
    },
    // 发送主评论
    sendComment(content) {
        const { commentInput, id } = this.data;
        const realContent = typeof content === 'string' ? content : commentInput;
        if (!realContent.trim()) return;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            return;
        }
        wx.request({
            url: `${baseUrl}/comments/add`,
            method: 'POST',
            header: { 'content-type': 'application/json' },
            data: {
                content: realContent,
                userId: userInfo.id,
                commodityId: id,
                parentId: null
            },
            success: (res) => {
                const result = res.data;
                if (result.status === 'SUCCESS') {
                    wx.showToast({ title: '评论成功', icon: 'success' });
                    const detail=this.data.detail;
                    detail.commentCount=detail.commentCount+1;
                    console.log("commentCount:"+detail.commentCount)
                    this.setData({ commentInput: '', commentInputFocus: false, keyboardHeight: 0 ,detail:detail});
                    this.loadComments();
                }else{
                    wx.showToast({
                        title: res.data.message || '评论失败',
                        icon: 'none',
                        duration: 3000
                      });
                }
            },
            fail: () => {
                wx.showToast({ title: '评论失败', icon: 'none' });
            }
        });
    },
    // 快捷评论点击
    onQuickCommentTap(e) {
        const content = e.currentTarget.dataset.text;
        if (this.data.replyToCommentId || this.data.showReplyModal) {
            this.sendReply(content);
        } else {
            this.sendComment(content);
        }
    },
    // 输入框回车发送评论
    onCommentConfirm(e) {
        this.sendComment(e.detail.value);
    },
    // 回车发送回复
    onReplyConfirm(e) {
        this.sendReply(e.detail.value);
    },
    // 时间格式化
    formatDisplayTime(updateTime) {
        let date;
        if (typeof updateTime === 'number') {
            date = new Date(updateTime);
        } else if (typeof updateTime === 'string') {
            date = new Date(updateTime.replace(/-/g, '/'));
        } else {
            return '';
        }
        const now = new Date();
        const nowZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const dateZero = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const diffMs = now - date;
        const diffMinutes = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor((nowZero - dateZero) / 86400000);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const nowYear = now.getFullYear();
        if (diffDays === 0) {
            if (diffMinutes < 60) {
                return `${diffMinutes <= 0 ? 1 : diffMinutes}分钟前`;
            } else {
                return `${diffHours}小时前`;
            }
        } else if (diffDays === 1) {
            return '1天前';
        } else if (diffDays === 2) {
            return '2天前';
        } else if (diffDays === 3) {
            return '3天前';
        } else if (diffDays > 3 && year === nowYear) {
            return `${month}-${day < 10 ? '0' + day : day}`;
        } else {
            return `${year}-${month < 10 ? '0' + month : month}-${day < 10 ? '0' + day : day}`;
        }
    },
    // 长按评论触发删除弹窗
    onCommentLongPress(e) {
        // 强制类型转换，确保 id 正确
        const commentId = Number(e.currentTarget.dataset.commentId);
        const userId = Number(e.currentTarget.dataset.userid);
        const isReply = e.currentTarget.dataset.isreply === 'true' || e.currentTarget.dataset.isreply === true;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo || userInfo.id !== userId) return;
        wx.showActionSheet({
            itemList: ['删除', '取消'],
            success: (res) => {
                if (res.tapIndex === 0) {
                    wx.showModal({
                        title: '确认删除',
                        content: isReply ? '确定要删除这条回复吗？' : '确定要删除这条评论及其所有回复吗？',
                        confirmText: '确定',
                        cancelText: '取消',
                        success: (modalRes) => {
                            if (modalRes.confirm) {
                                this.deleteComment(commentId, userInfo.id);
                            }
                        }
                    });
                }
            }
        });
    },
    // 删除评论请求
    deleteComment(commentId, userId) {
        wx.request({
            url: `${baseUrl}/comments/${commentId}?userId=${userId}`,
            method: 'DELETE',
            success: (res) => {
                if (res.statusCode === 200 && res.data) {
                    wx.showToast({ title: '删除成功', icon: 'success' });
                    this.loadComments();
                } else {
                    wx.showToast({ title: '删除失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '网络错误', icon: 'none' });
            }
        });
    },
    // 图片预览
    onPreviewImage(e) {
        const current = e.currentTarget.dataset.src;
        const urls = this.data.detail.images;
        const fullUrls=urls.map(item=>{
            return baseUrl+'/'+item;
       });
       console.log("full urls:"+fullUrls);
       console.log("current: "+current);
        wx.previewImage({
            current:current,
            urls:fullUrls
        });
    },

    onLikeTap(e) {
       
        const itemId = this.data.id;
        const detail=this.data.detail;
        const that=this;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            return;
        }
        wx.request({
            url: `${baseUrl}/comments/like/toggle`,
            method: 'GET',
           
            data: {
                commodityId:itemId,
                userId: userInfo.id
            },
            success: (res) => {
                // 假设后端返回 { liked: true/false, likeCount: 数量 }
                if (res.statusCode === 200 ) {
                    const liked=detail.currentUserLike;
                    const likeCount=detail.likeCount;
                    detail.currentUserLike=!liked;
                  //  console.log("user:"+list[itemIndex].currentUserLike);
                    detail.likeCount=liked?likeCount-1:likeCount+1;
                    that.setData({ detail });
                } else {
                    wx.showToast({ title: '操作失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '网络错误', icon: 'none' });
            }
        });
    },
});