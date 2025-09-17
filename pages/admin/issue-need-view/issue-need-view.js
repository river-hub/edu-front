// pages/admin/issue-need-view/issue-need-view.js
import { baseUrl } from '../../../utils/api';

Page({

    /**
     * 页面的初始数据
     */
    data: {
        baseUrl: baseUrl,
        needList: [],
        adminInfo: null,

       // 评论相关
        showCommentModal: false,
        commentList: [],
        commentInput: '',
        currentCommentItemIndex: null,
        replyToCommentId: null, // 当前要回复的评论id
        replyInput: '', // 回复输入内容
        showInputBar: false, // 控制评论输入框显示
        inputFocus: false, // 控制输入框聚焦
        replyToUserName: '', // 回复的用户名
        shareItemIndex: null, // 记录当前要分享的itemIndex
        showReplyModal: false, // 新增：控制回复弹窗显示
        keyboardHeight: 0, // 新增：键盘高度
        commentInputFocus: false, // 主评论输入框focus
        replyInputFocus: false, // 回复输入框focus
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        // 获取本地存储的管理员信息
        const adminInfo = wx.getStorageSync('adminInfo');
        if (adminInfo) {
            this.setData({ adminInfo });
            this.loadNeedList();
        } else {
            wx.showToast({
                title: '请先登录',
                icon: 'none',
                duration: 2000
            });
            setTimeout(() => {
                wx.navigateBack();
            }, 2000);
        }
    },

    /**
     * 生命周期函数--监听页面初次渲染完成
     */
    onReady() {

    },

    /**
     * 生命周期函数--监听页面显示
     */
    onShow() {
        if (this.data.adminInfo) {
            this.loadNeedList();
        }
    },

    /**
     * 生命周期函数--监听页面隐藏
     */
    onHide() {

    },

    /**
     * 生命周期函数--监听页面卸载
     */
    onUnload() {

    },

    /**
     * 页面相关事件处理函数--监听用户下拉动作
     */
    onPullDownRefresh() {
        this.loadNeedList();
        wx.stopPullDownRefresh();
    },

    /**
     * 页面上拉触底事件的处理函数
     */
    onReachBottom() {

    },


    // 加载需求列表
    loadNeedList() {
        if (!this.data.adminInfo) {
            return;
        }
        
        const adminId = this.data.adminInfo.id;
        wx.showLoading({
            title: '加载中...',
            mask: true
        });

        wx.request({
            url: baseUrl + `/medMaterial/list-user-collect`,
            method: 'GET',
            data: {
                userId: adminId,
            },
            success: (res) => {
                wx.hideLoading();
                console.log("获取的需求列表为：",res)
                if (res.data.status === 'SUCCESS') {
                    console.log("process:"+res.data.data)
                    this.setData({
                        needList: res.data.data
                    });
                } else {
                    wx.showToast({
                        title: '获取需求数据失败',
                        icon: 'none',
                        duration: 2000
                    });
                }
            },
            fail: (error) => {
                wx.hideLoading();
                console.error('获取需求列表失败：', error);
                wx.showToast({
                    title: '网络请求失败',
                    icon: 'none',
                    duration: 2000
                });
            }
        });
    },

    // 跳转到需求详情
    goToNeedDetail(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/admin/issue-need-detail/issue-need-detail?id=${id}`
        });
    },
        // 删除按钮点击
        onDeleteTap(e) {
            const itemIndex = e.currentTarget.dataset.itemIndex;
            const item = this.data.needList[itemIndex];
            console.log("item",item)
            const medMaterialId = item.id;
            const that = this;
            wx.showModal({
                title: '确认删除',
                content: '确定要删除吗？删除后不可恢复。',
                confirmColor: '#ff3b30',
                success(res) {
                    if (res.confirm) {
                        wx.showLoading({ title: '正在删除...', mask: true });
                        wx.request({
                            url: baseUrl + '/medMaterial/delete/' + medMaterialId,
                            method: 'POST',
                            success: (resp) => {
                                wx.hideLoading();
                                if (resp.data && resp.data.status === 'SUCCESS') {
                                    wx.showToast({ title: '删除成功', icon: 'success' });
                                    that.loadNeedList();
                                } else {
                                    wx.showToast({ title: '删除失败', icon: 'none' });
                                }
                            },
                            fail: (err) => {
                                wx.hideLoading();
                                wx.showToast({ title: '网络错误', icon: 'none' });
                            }
                        });
                    }
                }
            });
        },
 
          /**
     * 点击评论按钮
     */
    onCommentTap(e) {
        const itemIndex = e.currentTarget.dataset.itemIndex;
        this.setData({
            showCommentModal: true,
            currentCommentItemIndex: itemIndex,
            commentInput: '',
            replyToCommentId: null, // 打开弹窗时清空回复状态
            replyInput: '',
            showInputBar: false // 默认不显示输入框
        });
        this.loadComments(itemIndex);
    },
    /**
     * 加载评论（从后端获取）
     */
    loadComments(itemIndex) {
        const item = this.data.needList[itemIndex];
        if (!item) {
            wx.showToast({ title: '数据未加载完成，请稍后再试', icon: 'none' });
            return;
        }
        const commodityId = item.id;
        const that = this;
       
        wx.request({
            url: `${baseUrl}/comments/${commodityId}`,
            method: 'GET',
            success(res) {
                if (res.statusCode === 200 && Array.isArray(res.data)) {
                  console.log("后端返回数据：",res.data)
                    const comments = res.data;
                    that.setData({
                        commentList: comments
                    });
                } else {
                    that.setData({ commentList: [] });
                    wx.showToast({ title: '暂无评论', icon: 'none' });
                }
            },
            fail() {
                that.setData({ commentList: [] });
                wx.showToast({ title: '评论加载失败', icon: 'none' });
            }
        });
    },
   
    /**
     * 关闭评论弹窗
     */
    closeCommentModal() {
        this.setData({
            showCommentModal: false,
            commentList: [],
            commentInput: '',
            currentCommentItemIndex: null
        });
        // 关闭评论弹窗后刷新主列表
      //  this.fetchData(true);
    },

    /**
     * 主评论输入框聚焦
     */
    onCommentFocus(e) {
        this.setData({
            keyboardHeight: e.detail.height || 0,
            commentInputFocus: true
        });
    },

    /**
     * 主评论输入框失焦
     */
    onCommentBlur(e) {
        this.setData({
            keyboardHeight: 0,
            commentInputFocus: false
        });
    },

    /**
     * 回复输入框聚焦
     */
    onReplyFocus(e) {
        this.setData({
            keyboardHeight: e.detail.height || 0,
            replyInputFocus: true
        });
    },

    /**
     * 回复输入框失焦
     */
    onReplyBlur(e) {
        this.setData({
            keyboardHeight: 0,
            replyInputFocus: false
        });
    },

    /**
     * 打开回复弹窗
     */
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
            keyboardHeight: 0 // 由input focus事件设置
        });
    },

    /**
     * 关闭回复弹窗
     */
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

    /**
     * 回复输入
     */
    onReplyInput(e) {
        this.setData({
            replyInput: e.detail.value
        });
    },

    /**
     * 发送回复
     */
    sendReply(content) {
        const { replyInput, replyToCommentId, currentCommentItemIndex } = this.data;
        const realContent = typeof content === 'string' ? content : replyInput;
        if (!realContent.trim()) return;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            return;
        }
        const item = this.data.needList[currentCommentItemIndex];
        if (!item) {
            wx.showToast({ title: '数据未加载', icon: 'none' });
            return;
        }
        wx.request({
            url: `${baseUrl}/comments/reply`,
            method: 'POST',
            header: { 'content-type': 'application/json' },
            data: {
                content: realContent,
                userId: userInfo.id,
                commodityId: item.id,
                parentId: replyToCommentId
            },
            success: (res) => {
                const result = res.data;
                if (result.status === 'SUCCESS') {
                    wx.showToast({ title: '回复成功', icon: 'success' });
                    this.setData({ replyInput: '', replyToCommentId: null, showReplyModal: false, replyInputFocus: false, keyboardHeight: 0 });
                    this.loadComments(currentCommentItemIndex);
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

    /**
     * 主评论输入
     */
    onCommentInput(e) {
        this.setData({
            commentInput: e.detail.value
        });
    },

    /**
     * 发送主评论
     */
    sendComment(content) {
        const { commentInput, currentCommentItemIndex } = this.data;
        const realContent = typeof content === 'string' ? content : commentInput;
        if (!realContent.trim()) return;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            return;
        }
        const item = this.data.needList[currentCommentItemIndex];
        if (!item) {
            wx.showToast({ title: '数据未加载', icon: 'none' });
            return;
        }
        wx.request({
            url: `${baseUrl}/comments/add`,
            method: 'POST',
            header: { 'content-type': 'application/json' },
            data: {
                content: realContent,
                userId: userInfo.id,
                commodityId: item.id,
                parentId: null
            },
            success: (res) => {
                const result = res.data;
                if (result.status === 'SUCCESS') {
                    wx.showToast({ title: '评论成功', icon: 'success' });
                    this.setData({ commentInput: '', commentInputFocus: false, keyboardHeight: 0 });
                    this.loadComments(currentCommentItemIndex);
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

    /**
     * 快捷评论点击
     */
    onQuickCommentTap(e) {
        const content = e.currentTarget.dataset.text;
        if (this.data.replyToCommentId || this.data.showReplyModal) {
            // 回复状态，快捷内容作为回复
            this.sendReply(content);
        } else {
            // 普通评论
            this.sendComment(content);
        }
    },

   
    /**
     * 分享按钮点击事件
     */
    onShareTap(e) {
        const itemIndex = e.currentTarget.dataset.itemIndex;
      
        // 记录当前要分享的itemIndex，onShareAppMessage用
        this.setData({ shareItemIndex: itemIndex });
        // const item = this.data.needList[itemIndex];
        //if (!item) return;
        // 主动调起分享面板
        console.log("share:")
        wx.showShareMenu({
            withShareTicket: true
        });

    },
               /**
         * 用户点击右上角分享
         */
    onShareAppMessage(res) {
            const itemIndex = this.data.shareItemIndex;
            console.log('share:'+JSON.stringify(res));
            const item = this.data.needList[itemIndex];
            // 默认分享内容
            let title = '快来看看这个内容吧！';
            let path = '/pages/user/need-detail/need-detail?id='+item.id;
            let imageUrl = '';
            if (item) {
                title = item.note || item.name || '快来看看这个内容吧！';
                // 可根据实际情况拼接详情页path
                // path = `/pages/user/need/need?id=${item.id}`;
                imageUrl = (item.images && item.images.length > 0) ? baseUrl+'/'+item.images[0] : 
                           (item.image || '');
            }
            // 清空shareItemIndex
            //this.setData({ shareItemIndex: null });
            return {
                title,
                path,
                imageUrl
            };
        },

    /**
     * 长按评论触发删除弹窗
     */
    onCommentLongPress(e) {
        // 强制类型转换，确保 id 正确
        const commentId = Number(e.currentTarget.dataset.commentId);
        const userId = Number(e.currentTarget.dataset.userid);
        const isReply = e.currentTarget.dataset.isreply === 'true' || e.currentTarget.dataset.isreply === true;
        const userInfo = wx.getStorageSync('adminInfo');
        console.log('长按参数：', { commentId, isReply, userId });
        if (!userInfo) return;
        wx.showActionSheet({
            itemList: ['删除'],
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

    /**
     * 删除评论请求
     */
    deleteComment(commentId, userId) {
        const { currentCommentItemIndex } = this.data;
        wx.request({
            url: `${baseUrl}/comments/${commentId}?userId=${userId}`,
            method: 'DELETE',
            success: (res) => {
                if (res.statusCode === 200 && res.data) {
                    wx.showToast({ title: '删除成功', icon: 'success' });
                    this.loadComments(currentCommentItemIndex);
                } else {
                    wx.showToast({ title: '删除失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '网络错误', icon: 'none' });
            }
        });
    },

    // 新增：输入框回车发送评论
    onCommentConfirm(e) {
        // e.detail.value 是当前输入框内容
        this.sendComment(e.detail.value);
    },
    // 新增：回车发送回复
    onReplyConfirm(e) {
        this.sendReply(e.detail.value);
    },
})