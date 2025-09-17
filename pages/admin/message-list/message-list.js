// pages/admin/message-list/message-list.js
import { baseUrl } from '../../../utils/api';
Page({

    /**
     * 页面的初始数据
     */
    data: {
        messagesList:[],
         userInfo: [],
         isLoggedIn: false,
         isLoading: false,
         // 滑动相关
         touchStartX: 0,
         touchingIndex: null
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        this.checkLoginStatus();
    },

    // 检查登录状态
    checkLoginStatus() {
        const userInfo = wx.getStorageSync('adminInfo');
        const isLoggedIn = !!userInfo;
        this.setData({
            isLoggedIn,
            userInfo: userInfo || []
        });
        
        if (isLoggedIn) {
            this.loadMessageList();
        }
    },

    // 跳转到登录页面
    goToLogin() {
        wx.switchTab({
            url: '/pages/user/profile/profile'
        });
    },

    loadMessageList() {
        const userId = parseInt(this.data.userInfo.id);
        if (isNaN(userId)) {
            console.error('用户ID无效');
            return;
        }
        this.setData({ isLoading: true });
        wx.request({
            url: baseUrl+`/messages/user/conversations/${userId}`,
            success: (res) => {
                console.log("data：",res);
                // 处理时间格式和图片URL
                const formattedList = res.data.map(item => ({
                    ...item,
                    lastMessageTime: this.formatTime(item.lastMessageTime),
                    image: item.image ? `${baseUrl}/${item.image}` : '/images/default-avatar.png',
                    offsetX: 0, // 初始化滑动距离
                    isTop: false // 初始化置顶状态
                }));
                this.setData({
                    messagesList: formattedList,
                    isLoading: false
                });
            },
            fail: (error) => {
                console.error('获取消息列表失败：', error);
                wx.showToast({
                    title: '获取消息列表失败',
                    icon: 'none'
                });
                this.setData({ isLoading: false });
            }
        });
    },

    // 格式化时间
    formatTime(timeStr) {
        const date = new Date(timeStr);
        const now = new Date();
        const diff = now - date;
        
        // 如果是今天的消息
        if (diff < 24 * 60 * 60 * 1000) {
            return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        }
        // 如果是昨天的消息
        if (diff < 48 * 60 * 60 * 1000) {
            return '昨天';
        }
        // 如果是今年的消息
        if (date.getFullYear() === now.getFullYear()) {
            return `${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
        }
        // 其他情况显示完整日期
        return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    },

    onMessageTap(e){
      console.log("点击事件已触发")
        const index = e.currentTarget.dataset.index;
        const item = this.data.messagesList[index];
        if (item.offsetX && item.offsetX !== 0) {
            // 如果已左滑，先收回
            const messagesList = this.data.messagesList.map((it, i) => ({ ...it, offsetX: 0 }));
            this.setData({ messagesList });
            return;
        }
        const id = e.currentTarget.dataset.id;
        const productId = e.currentTarget.dataset.productid;
        wx.navigateTo({
            url: `/pages/admin/conversation/conversation?conversationId=${id}&&productId=${productId}`
        });
    },

    // 处理图片加载失败
    onImageError(e) {
        const index = e.currentTarget.dataset.index;
        const defaultAvatar = '/images/default-avatar.png';
        const messagesList = this.data.messagesList;
        messagesList[index].image = defaultAvatar;
        this.setData({
            messagesList: messagesList
        });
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
        // 每次显示页面时检查登录状态
        this.checkLoginStatus();
        this.loadMessageList();
        console.log("onshow已触发")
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
        if (this.data.isLoggedIn) {
            this.loadMessageList();
            // 在请求完成后停止下拉刷新动画
            wx.stopPullDownRefresh();
        } else {
            wx.stopPullDownRefresh();
        }
    },

    /**
     * 页面上拉触底事件的处理函数
     */
    onReachBottom() {

    },

    /**
     * 用户点击右上角分享
     */
    onShareAppMessage() {

    },

    // ====== 左滑手势相关 ======
    onTouchStart(e) {
        this.touchStartX = e.touches[0].clientX;
        this.setData({ touchingIndex: e.currentTarget.dataset.index });
    },
    onTouchMove(e) {
        const moveX = e.touches[0].clientX;
        const diffX = moveX - this.touchStartX;
        const index = e.currentTarget.dataset.index;
        let offsetX = diffX < 0 ? Math.max(diffX, -90) : 0; // 最多左滑90px
        const messagesList = this.data.messagesList.map((item, i) => ({
            ...item,
            offsetX: i == index ? offsetX : 0
        }));
        this.setData({ messagesList });
    },
    onTouchEnd(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.messagesList[index];
        let offsetX = item.offsetX < -45 ? -90 : 0; // 超过45px就展开，否则回弹
        const messagesList = this.data.messagesList.map((item, i) => ({
            ...item,
            offsetX: i == index ? offsetX : 0
        }));
        this.setData({ messagesList, touchingIndex: null });
    },
    // ====== 操作按钮 ======
    onTopTap(e) {
        const index = e.currentTarget.dataset.index;
        let list = this.data.messagesList.slice();
        const [item] = list.splice(index, 1);
        if (item.isTop) {
            // 取消置顶：isTop=false，插入到首个非置顶后
            item.isTop = false;
            // 找到第一个非置顶的位置
            let insertIdx = 0;
            while (insertIdx < list.length && list[insertIdx].isTop) insertIdx++;
            list.splice(insertIdx, 0, item);
        } else {
            // 先将所有isTop设为false
            list.forEach(i => i.isTop = false);
            // 置顶：isTop=true，移到最前
            item.isTop = true;
            list.unshift(item);
        }
        item.offsetX = 0;
        this.setData({ messagesList: list });
    },
    onDeleteTap(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.messagesList[index];
        // 假设后端删除接口为 DELETE /messages/user/conversations/:id
        wx.request({
            url: `${baseUrl}/messages/user/conversations/${item.id}`,
            method: 'DELETE',
            success: (res) => {
                if (res.statusCode === 200) {
                    let list = this.data.messagesList.slice();
                    list.splice(index, 1);
                    this.setData({ messagesList: list });
                    wx.showToast({ title: '删除成功', icon: 'success' });
                } else {
                    wx.showToast({ title: '删除失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '网络错误', icon: 'none' });
            }
        });
    },
})